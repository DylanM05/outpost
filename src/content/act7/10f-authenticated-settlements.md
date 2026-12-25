---
id: authenticated-settlements
title: Serve the settlement API
system: Settlement API
symbol: controller
scene: tests
skills: auth, api-design, sql
---

## Briefing

Valley authenticates the bridge with its own key. Ridge operators carry separate tokens. Serve the imported stock and make sure every successful order belongs to the operator who signed in.

## Objective

Complete `SettlementBridge.handle(self, request)`. The supplied class includes sync, SQLite tables, `_headers(request)` for lowercase header names, `_verify_token(token)` for claims or `None`, and `_resp(status, data)` for JSON responses. Requests have `method`, `path`, `headers` and a string `body`.

- Public `GET /catalog` returns `200` and a list of objects with `sku`, `name`, `category` and `quantity`, sorted by SKU. Support `?category=fuel` to filter the list.
- `POST /orders` requires a valid `Authorization: Bearer <token>` or returns `401`. Require a JSON object with a nonempty string `sku` and positive integer `quantity` or return `400`. Reject booleans.
- Return `404` for an unknown SKU or route and `409` for insufficient stock. Otherwise deduct stock and insert an order in one transaction. Return `201` with `id`, `user` from the token's `sub`, `sku` and `quantity`.

## Concept

The bridge uses the Valley key to read stock. It uses the local token to decide who can buy it. A conditional update can check the available quantity and deduct the stock in the same statement.

## Hints

1. Parse the path with `urlparse` and its query with `parse_qs`.
2. Strip the Bearer prefix before calling `self._verify_token`. Validate the order after authentication.
3. Use `UPDATE catalog SET quantity = quantity - ? WHERE sku = ? AND quantity >= ?`. Check `rowcount` before inserting the order and committing.

## Provided

```python
import base64
import hashlib
import hmac
import json
from urllib.parse import parse_qs, urlparse


class SettlementBridge:
    def __init__(self, conn, valley_transport, valley_url, valley_token, api_secret, webhook_secret, now_fn=lambda: 1000):
        self.conn = conn
        self.valley_transport = valley_transport
        self.valley_url = valley_url.rstrip("/")
        self.valley_token = valley_token
        self.api_secret = api_secret
        self.webhook_secret = webhook_secret
        self.now_fn = now_fn

        self.conn.execute("PRAGMA foreign_keys = ON")
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS catalog (
                sku TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK (quantity >= 0)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user TEXT NOT NULL,
                sku TEXT NOT NULL REFERENCES catalog(sku),
                quantity INTEGER NOT NULL CHECK (quantity > 0)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS webhook_events (
                event_id TEXT PRIMARY KEY
            )
            """
        )
        self.conn.commit()

    def sync_from_valley(self):
        headers = {
            "Authorization": f"Bearer {self.valley_token}",
            "Accept": "application/json",
        }
        page = 1
        items = []
        while page is not None:
            url = f"{self.valley_url}/catalog?page={page}"
            resp = None
            for _ in range(3):
                resp = self.valley_transport("GET", url, headers=headers, body=None)
                status = resp["status"]
                if status != 429 and not (500 <= status < 600):
                    break
            status = resp["status"]
            if status == 401:
                raise PermissionError("unauthorized")
            if status != 200:
                raise RuntimeError(f"http {status}")
            data = json.loads(resp["body"])
            items.extend(data["items"])
            page = data["next_page"]
        with self.conn:
            for item in items:
                self.conn.execute(
                    """
                    INSERT INTO catalog (sku, name, category, quantity)
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT(sku) DO UPDATE SET
                        name = excluded.name,
                        category = excluded.category,
                        quantity = excluded.quantity
                    """,
                    (item["sku"], item["name"], item["category"], item["quantity"]),
                )
        return len(items)

    def _resp(self, status, data):
        return {
            "status": status,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps(data),
        }

    def _headers(self, request):
        return {k.lower(): v for k, v in request.get("headers", {}).items()}

    def _verify_token(self, token):
        if not isinstance(token, str) or not token.isascii() or token.count(".") != 1:
            return None
        p, sig = token.split(".")
        expected = hmac.new(self.api_secret.encode("utf-8"), p.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        try:
            claims = json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)).decode("utf-8"))
        except Exception:
            return None
        if not isinstance(claims, dict) or claims.get("exp", 0) <= self.now_fn() or not isinstance(claims.get("sub"), str):
            return None
        return claims
```

## Starter: guided

```diff
-                "UPDATE catalog SET quantity = quantity - ? WHERE sku = ? AND quantity >= ?",
+                # Does a successful order remove stock?
+                "UPDATE catalog SET quantity = quantity + ? WHERE sku = ? AND quantity >= ?",
```

## Starter: standard

```python
    def handle(self, request):
        method = request["method"].upper()
        parsed = urlparse(request["path"])
        path = parsed.path
        query = {k: vals[0] for k, vals in parse_qs(parsed.query).items()}
        headers = self._headers(request)

        if method == "GET" and path == "/catalog":
            category = query.get("category")
            if category is not None:
                rows = self.conn.execute(
                    "SELECT sku, name, category, quantity FROM catalog WHERE category = ? ORDER BY sku ASC",
                    (category,),
                ).fetchall()
            else:
                rows = self.conn.execute(
                    "SELECT sku, name, category, quantity FROM catalog ORDER BY sku ASC"
                ).fetchall()
            return self._resp(
                200,
                [{"sku": r[0], "name": r[1], "category": r[2], "quantity": r[3]} for r in rows],
            )

        if method == "POST" and path == "/orders":
            auth = headers.get("authorization", "")
            if not auth.startswith("Bearer "):
                return self._resp(401, {"error": "unauthorized"})
            claims = self._verify_token(auth[7:])
            if claims is None:
                return self._resp(401, {"error": "unauthorized"})
            # Validate the body and commit the order with its stock change.
            return self._resp(501, {})

        return self._resp(404, {"error": "not found"})
```

## Starter: challenge

```python
    def handle(self, request):
        return self._resp(404, {"error": "not found"})
```

## Checks

```python
import base64 as _b64, hashlib as _hl, hmac as _hm, json as _json, sqlite3 as _sq

API_SECRET = "ridge-api-secret"
HOOK_SECRET = "valley-hook-secret"

def _mint(sub, exp=5000):
    raw = _json.dumps({"sub": sub, "exp": exp}, sort_keys=True, separators=(",", ":")).encode()
    p = _b64.urlsafe_b64encode(raw).decode().rstrip("=")
    s = _hm.new(API_SECRET.encode(), p.encode(), _hl.sha256).hexdigest()
    return f"{p}.{s}"

def _valley_server():
    attempts = [0]
    pages = [
        [
            {"sku": "FUEL-1", "name": "Winter fuel", "category": "fuel", "quantity": 10},
            {"sku": "ROPE-1", "name": "Climbing rope", "category": "gear", "quantity": 4},
        ],
        [
            {"sku": "FLARE-1", "name": "Signal flare", "category": "safety", "quantity": 6},
        ],
    ]
    def transport(method, url, headers=None, body=None):
        auth = {k.lower(): v for k, v in (headers or {}).items()}.get("authorization")
        if auth != "Bearer valley-key":
            return {"status": 401, "headers": {}, "body": '{"error":"bad token"}'}
        page = int(url.split("page=")[-1])
        if page == 2 and attempts[0] == 0:
            attempts[0] += 1
            return {"status": 503, "headers": {}, "body": '{"error":"busy"}'}
        nxt = page + 1 if page < len(pages) else None
        return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": _json.dumps({"items": pages[page - 1], "next_page": nxt})}
    return transport

conn = _sq.connect(":memory:")
bridge = get("SettlementBridge")(conn, _valley_server(), "https://valley.local", "valley-key", API_SECRET, HOOK_SECRET, now_fn=lambda: 1000)

expect("sync_from_valley retries 503 and syncs all 3 items", lambda: bridge.sync_from_valley(), 3)

def _call(method, path, body=None, headers=None):
    h = dict(headers or {})
    raw = "" if body is None else (body if isinstance(body, str) else _json.dumps(body))
    r = bridge.handle({"method": method, "path": path, "headers": h, "body": raw})
    return r["status"], (_json.loads(r["body"]) if r["body"] else None)

expect(
    "GET /catalog?category=fuel filters and orders cleanly",
    lambda: _call("GET", "/catalog?category=fuel"),
    (200, [{"sku": "FUEL-1", "name": "Winter fuel", "category": "fuel", "quantity": 10}]),
)

tok = _mint("mara")
expect(
    "POST /orders deducts stock and returns 201",
    lambda: (_call("POST", "/orders", {"sku": "FUEL-1", "quantity": 7}, {"Authorization": f"Bearer {tok}"}), _call("GET", "/catalog?category=fuel")[1][0]["quantity"]),
    ((201, {"id": 1, "user": "mara", "sku": "FUEL-1", "quantity": 7}), 3),
)
expect("orders need a local token", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1})[0], 401)
```

## Hidden checks

```python
expect("GET /catalog returns all 3 items sorted by sku", lambda: [x["sku"] for x in _call("GET", "/catalog")[1]], ["FLARE-1", "FUEL-1", "ROPE-1"])
expect("the Valley key cannot authorize local orders", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1}, {"Authorization": "Bearer valley-key"})[0], 401)
expect("POST /orders with expired token returns 401", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1}, {"Authorization": f"Bearer {_mint('mara', exp=500)}"})[0], 401)
expect("POST /orders exceeding stock returns 409", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 99}, {"Authorization": f"Bearer {tok}"})[0], 409)
expect("POST /orders unknown SKU returns 404", lambda: _call("POST", "/orders", {"sku": "NOPE", "quantity": 1}, {"Authorization": f"Bearer {tok}"})[0], 404)
expect("booleans are not quantities", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": True}, {"Authorization": f"Bearer {tok}"})[0], 400)
expect("only the successful order was recorded", lambda: conn.execute("SELECT user, sku, quantity FROM orders").fetchall(), [("mara", "FUEL-1", 7)])
expect("rejected orders preserve stock", lambda: conn.execute("SELECT quantity FROM catalog WHERE sku = 'ROPE-1'").fetchone()[0], 4)
expect("unknown routes", lambda: _call("GET", "/missing")[0], 404)
def _crash(event, action):
    # Fail one of the two writes, then drop whatever was not committed.
    conn.execute(f"CREATE TEMP TRIGGER crash BEFORE {event} BEGIN SELECT RAISE(ABORT, 'crash'); END")
    safe(action)
    conn.rollback()
    conn.execute("DROP TRIGGER IF EXISTS crash")

def _units():
    # Stock on the shelf plus stock in orders never changes.
    shelf = conn.execute("SELECT quantity FROM catalog WHERE sku = 'ROPE-1'").fetchone()[0]
    return shelf + conn.execute("SELECT COALESCE(SUM(quantity), 0) FROM orders WHERE sku = 'ROPE-1'").fetchone()[0]

def _crash_order(event):
    _crash(event, lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1}, {"Authorization": f"Bearer {tok}"}))
    return _units()
expect("a crash while ordering loses no stock", lambda: (_crash_order("INSERT ON orders"), _crash_order("UPDATE ON catalog")), (4, 4), "Commit once, after both writes.")
```

## Solution

```python
    def handle(self, request):
        method = request["method"].upper()
        parsed = urlparse(request["path"])
        path = parsed.path
        query = {k: vals[0] for k, vals in parse_qs(parsed.query).items()}
        headers = self._headers(request)

        if method == "GET" and path == "/catalog":
            category = query.get("category")
            if category is not None:
                rows = self.conn.execute(
                    "SELECT sku, name, category, quantity FROM catalog WHERE category = ? ORDER BY sku ASC",
                    (category,),
                ).fetchall()
            else:
                rows = self.conn.execute(
                    "SELECT sku, name, category, quantity FROM catalog ORDER BY sku ASC"
                ).fetchall()
            return self._resp(
                200,
                [{"sku": r[0], "name": r[1], "category": r[2], "quantity": r[3]} for r in rows],
            )

        if method == "POST" and path == "/orders":
            auth = headers.get("authorization", "")
            if not auth.startswith("Bearer "):
                return self._resp(401, {"error": "unauthorized"})
            claims = self._verify_token(auth[7:])
            if claims is None:
                return self._resp(401, {"error": "unauthorized"})
            try:
                body = json.loads(request.get("body", ""))
            except (json.JSONDecodeError, TypeError):
                return self._resp(400, {"error": "invalid json"})
            if not isinstance(body, dict):
                return self._resp(400, {"error": "invalid json"})
            sku = body.get("sku")
            qty = body.get("quantity")
            if not isinstance(sku, str) or not sku or isinstance(qty, bool) or not isinstance(qty, int) or qty <= 0:
                return self._resp(400, {"error": "invalid order"})
            if self.conn.execute("SELECT 1 FROM catalog WHERE sku = ?", (sku,)).fetchone() is None:
                return self._resp(404, {"error": "sku not found"})
            cur = self.conn.execute(
                "UPDATE catalog SET quantity = quantity - ? WHERE sku = ? AND quantity >= ?",
                (qty, sku, qty),
            )
            if cur.rowcount != 1:
                self.conn.rollback()
                return self._resp(409, {"error": "insufficient stock"})
            cur2 = self.conn.execute(
                "INSERT INTO orders (user, sku, quantity) VALUES (?, ?, ?)",
                (claims["sub"], sku, qty),
            )
            self.conn.commit()
            return self._resp(201, {"id": cur2.lastrowid, "user": claims["sub"], "sku": sku, "quantity": qty})

        return self._resp(404, {"error": "not found"})
```

## Restored

An order for seven units leaves three in the catalog. Valley is about to send a delivery confirmation twice.

## Explain

The bridge sends `Bearer valley-key` to Valley on every sync. Why does `POST /orders` with that same header return `401`?

Model answer: The two credentials answer different questions. The Valley key proves the bridge to Valley. An order needs a local token signed with `api_secret` whose `sub` names the operator who is buying. The Valley key isn't a signed local token, so `_verify_token` returns `None`.

1. The Valley key expired before the order arrived.
   Why not: The key has no expiry claim to check. It fails because it isn't a signed local token at all.
2. (correct) Orders need a token signed with `api_secret` that names the buyer, and the Valley key is neither.
3. The order body is checked first, and the key fails that check.
   Why not: Authentication runs before the body is read. A bad body returns `400`, not `401`.
4. The bridge should pass the key on to Valley and let Valley approve the order.
   Why not: Valley never sees local orders. The bridge decides who may buy with its own tokens.
