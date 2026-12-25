---
id: connect-the-settlements
title: Connect the settlements
system: Settlement bridge
symbol: controller
scene: tests
skills: http, sql, api-design, auth
assessment: true
---

## Briefing

Valley sent five units of fuel. Its first delivery confirmation reached the bridge, but the reply went missing. Valley will retry the same event. Make sure the second copy never credits another five units.

The starter includes working catalog sync, authenticated orders and routing. Complete the webhook independently. Hints unlock after your second submission.

## Objective

Find `receive_delivery(self, request)` at the end of `SettlementBridge`. Implement it for `POST /webhooks/valley`. Use `self._resp(status, data)` for JSON replies. Run the existing sync and order checks alongside your changes. Fuel should go from 10 to 3 to 8 and stay at 8.

1. Verify the case-insensitive `X-Signature` header against the HMAC-SHA256 hex digest of the original body string using `self.webhook_secret`. Return `401` for a missing or incorrect signature.
2. Decode the JSON object. Require nonempty strings `event_id` and `sku` and a positive integer `delta` (no booleans). Return `400` for malformed data.
3. If the ID exists in `webhook_events`, return `200` with `{"status": "duplicate"}`. Return `404` for an unknown SKU and leave its event ID available for retry.
4. Record the event ID and add the delta to `catalog.quantity` in one transaction. Commit and return `200` with `{"status": "applied"}`. Duplicate protection must survive a restart on the same database.

## Concept

A signature tells you who sent a message. The stored event ID tells you whether its stock change already took effect. Both checks matter when a valid message arrives twice.

## Hints

1. Look up `x-signature` in `self._headers(request)`. Compare the digest with `hmac.compare_digest` before decoding JSON.
2. Validate the fields before querying SQLite. Check the receipt before updating stock.
3. A transaction around the receipt and quantity change makes them durable together. Keep both writes on `self.conn`.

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

        if method == "POST" and path == "/webhooks/valley":
            return self.receive_delivery(request)

        return self._resp(404, {"error": "not found"})
```

## Starter

```python
    def receive_delivery(self, request):
        return self._resp(501, {"error": "delivery handler missing"})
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

hook_body = _json.dumps({"event_id": "v-100", "sku": "FUEL-1", "delta": 5})
hook_sig = _hm.new(HOOK_SECRET.encode(), hook_body.encode(), _hl.sha256).hexdigest()
expect(
    "signed webhook restocks FUEL-1 from 3 to 8",
    lambda: (_call("POST", "/webhooks/valley", hook_body, {"X-Signature": hook_sig}), _call("GET", "/catalog?category=fuel")[1][0]["quantity"]),
    ((200, {"status": "applied"}), 8),
)
expect(
    "duplicate webhook does not double-credit",
    lambda: (_call("POST", "/webhooks/valley", hook_body, {"X-Signature": hook_sig}), _call("GET", "/catalog?category=fuel")[1][0]["quantity"]),
    ((200, {"status": "duplicate"}), 8),
)
```

## Hidden checks

```python
expect("GET /catalog returns all 3 items sorted by sku", lambda: [x["sku"] for x in _call("GET", "/catalog")[1]], ["FLARE-1", "FUEL-1", "ROPE-1"])
expect("POST /orders without token returns 401", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1})[0], 401)
expect("POST /orders with expired token returns 401", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 1}, {"Authorization": f"Bearer {_mint('mara', exp=500)}"})[0], 401)
expect("POST /orders exceeding stock returns 409", lambda: _call("POST", "/orders", {"sku": "ROPE-1", "quantity": 99}, {"Authorization": f"Bearer {tok}"})[0], 409)
expect("POST /orders unknown SKU returns 404", lambda: _call("POST", "/orders", {"sku": "NOPE", "quantity": 1}, {"Authorization": f"Bearer {tok}"})[0], 404)
expect("webhook with wrong signature returns 401", lambda: _call("POST", "/webhooks/valley", hook_body, {"X-Signature": "deadbeef"})[0], 401)

# Re-syncing updates existing quantities via upsert cleanly
expect("second sync_from_valley upserts without IntegrityError", lambda: (bridge.sync_from_valley(), _call("GET", "/catalog?category=fuel")[1][0]["quantity"]), (3, 10))

# Bad remote token raises PermissionError
conn_bad = _sq.connect(":memory:")
bad_bridge = get("SettlementBridge")(conn_bad, _valley_server(), "https://valley.local", "wrong-key", API_SECRET, HOOK_SECRET)
def _sync_unauth():
    try:
        bad_bridge.sync_from_valley()
    except PermissionError:
        return "permission-error"
    return "no-error"
expect("sync_from_valley raises PermissionError on 401", _sync_unauth, "permission-error")

def _delivery(event):
    raw = _json.dumps(event)
    signature = _hm.new(HOOK_SECRET.encode(), raw.encode(), _hl.sha256).hexdigest()
    return _call("POST", "/webhooks/valley", raw, {"x-SIGNATURE": signature})

expect("invalid delta", lambda: _delivery({"event_id": "retry", "sku": "ROPE-1", "delta": True})[0], 400)
expect("unknown stock", lambda: _delivery({"event_id": "retry", "sku": "MISSING", "delta": 2})[0], 404)
expect("rejected events do not consume IDs", lambda: _delivery({"event_id": "retry", "sku": "ROPE-1", "delta": 2}), (200, {"status": "applied"}))
expect("both writes committed", lambda: conn.in_transaction, False)
bridge = get("SettlementBridge")(conn, _valley_server(), "https://valley.local", "valley-key", API_SECRET, HOOK_SECRET)
expect("receipts survive a restart", lambda: (_delivery({"event_id": "retry", "sku": "ROPE-1", "delta": 2}), conn.execute("SELECT quantity FROM catalog WHERE sku = 'ROPE-1'").fetchone()[0]), ((200, {"status": "duplicate"}), 6))
def _crash(event, action):
    # Fail one of the two writes, then drop whatever was not committed.
    conn.execute(f"CREATE TEMP TRIGGER crash BEFORE {event} BEGIN SELECT RAISE(ABORT, 'crash'); END")
    safe(action)
    conn.rollback()
    conn.execute("DROP TRIGGER IF EXISTS crash")

def _crash_delivery(event):
    before = conn.execute("SELECT quantity FROM catalog WHERE sku = 'ROPE-1'").fetchone()[0]
    _crash(event, lambda: _delivery({"event_id": event, "sku": "ROPE-1", "delta": 7}))
    recorded = conn.execute("SELECT COUNT(*) FROM webhook_events WHERE event_id = ?", (event,)).fetchone()[0]
    return conn.execute("SELECT quantity FROM catalog WHERE sku = 'ROPE-1'").fetchone()[0] - before - 7 * recorded
expect("a crash between the writes keeps the receipt and the stock in step", lambda: (_crash_delivery("UPDATE ON catalog"), _crash_delivery("INSERT ON webhook_events")), (0, 0), "Commit once, after both writes.")
```

## Solution

```python
    def receive_delivery(self, request):
        headers = self._headers(request)
        raw_body = request.get("body", "")
        sig = headers.get("x-signature", "")
        expected = hmac.new(self.webhook_secret.encode("utf-8"), raw_body.encode("utf-8"), hashlib.sha256).hexdigest()
        if not isinstance(sig, str) or not sig.isascii() or not hmac.compare_digest(sig, expected):
            return self._resp(401, {"error": "invalid signature"})
        try:
            body = json.loads(raw_body)
        except (json.JSONDecodeError, TypeError):
            return self._resp(400, {"error": "invalid payload"})
        if not isinstance(body, dict):
            return self._resp(400, {"error": "invalid payload"})
        event_id = body.get("event_id")
        sku = body.get("sku")
        delta = body.get("delta")
        if (
            not isinstance(event_id, str)
            or not event_id
            or not isinstance(sku, str)
            or not sku
            or isinstance(delta, bool)
            or not isinstance(delta, int)
            or delta <= 0
        ):
            return self._resp(400, {"error": "invalid payload"})
        if self.conn.execute("SELECT 1 FROM webhook_events WHERE event_id = ?", (event_id,)).fetchone() is not None:
            return self._resp(200, {"status": "duplicate"})
        if self.conn.execute("SELECT 1 FROM catalog WHERE sku = ?", (sku,)).fetchone() is None:
            return self._resp(404, {"error": "sku not found"})
        with self.conn:
            self.conn.execute("INSERT INTO webhook_events (event_id) VALUES (?)", (event_id,))
            self.conn.execute("UPDATE catalog SET quantity = quantity + ? WHERE sku = ?", (delta, sku))
        return self._resp(200, {"status": "applied"})
```

## Restored

Kestrel Ridge and Valley Station trade over one clean, signed, fault-tolerant bridge. The exchange is fully online.

## Explain

Valley sends the same stock update twice because it missed the first reply. Why commit the event ID and quantity change together?

Model answer: A crash between two commits could leave a receipt without the stock, or stock without a receipt. One transaction makes the retry safe in both cases.

1. So the sender receives the first reply even if the connection drops.
   Why not: A database commit cannot guarantee delivery of a network reply.
2. So two different shipments of the same item count as one.
   Why not: Different event IDs represent separate updates even for the same item.
3. (correct) So a retry can tell whether the stock change took effect.
