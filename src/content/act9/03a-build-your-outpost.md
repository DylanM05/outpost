---
id: build-your-outpost
title: Extend the alert broker
system: Capstone bay
symbol: controller
scene: tests
skills: architecture, sql, api-design
---

## Briefing

The Outpost Alert Broker is running. A weather alert went to two subscribers. One received it, one failed, and the publisher tried again. The operator wants to see how many deliveries succeeded and how many failures still need attention.

## Objective

The supplied v1 broker routes authenticated `GET /stats` requests to `stats(self)`. Implement that method at the end of `OutpostBroker`. Return a dictionary of live counts across **all** owners.

- `subscriptions` counts rows in `subscriptions`.
- `delivered` counts rows in `deliveries` whose status is `"delivered"`.
- `dead_letters` counts rows in `dead_letters`. Two failed attempts can leave two rows for the same event.

Leave authentication, subscriptions and publishing working. The handler already wraps your dictionary in a JSON response.

## Concept

The database records a successful delivery once per subscriber and event. Each failed attempt leaves a separate dead letter. Count the stored rows on every request so a retry or a restart cannot make the report stale.

## Hints

1. Use `self.conn.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0]` for one integer.
2. Filter the delivery rows by status. A later version will also store suppressed alerts.
3. Count every dead letter, including repeated failures of one event.

## Provided

```python
import base64
import hashlib
import hmac
import json
import sqlite3


def _matches(pattern, topic):
    if pattern.endswith(".*"):
        return topic.startswith(pattern[:-1])
    return pattern == topic


class OutpostBroker:
    def __init__(self, conn, secret, deliver_fn, now_fn=lambda: 1000):
        self.conn = conn
        self.secret = secret
        self.deliver_fn = deliver_fn
        self.now_fn = now_fn
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS subscriptions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                owner TEXT NOT NULL,
                pattern TEXT NOT NULL,
                target TEXT NOT NULL,
                UNIQUE(owner, pattern, target)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS deliveries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sub_id INTEGER NOT NULL,
                event_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                status TEXT NOT NULL,
                UNIQUE(sub_id, event_id)
            )
            """
        )
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS dead_letters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sub_id INTEGER NOT NULL,
                event_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                error TEXT NOT NULL
            )
            """
        )
        self.conn.commit()

    def _resp(self, status, data):
        return {
            "status": status,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps(data),
        }

    def _auth(self, request):
        headers = {k.lower(): v for k, v in request.get("headers", {}).items()}
        auth = headers.get("authorization", "")
        if not auth.startswith("Bearer "):
            return None
        token = auth[7:]
        if not token.isascii() or token.count(".") != 1:
            return None
        p, sig = token.split(".")
        expected = hmac.new(self.secret.encode("utf-8"), p.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        try:
            claims = json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)).decode("utf-8"))
        except Exception:
            return None
        if not isinstance(claims, dict) or claims.get("exp", 0) <= self.now_fn() or not isinstance(claims.get("sub"), str):
            return None
        return claims

    def _read_json(self, request):
        try:
            data = json.loads(request.get("body", ""))
            return data if isinstance(data, dict) else None
        except (json.JSONDecodeError, TypeError):
            return None

    def handle(self, request):
        claims = self._auth(request)
        if claims is None:
            return self._resp(401, {"error": "unauthorized"})
        method = request["method"].upper()
        path = request["path"].split("?", 1)[0]

        if method == "POST" and path == "/subscriptions":
            body = self._read_json(request)
            if not body:
                return self._resp(400, {"error": "invalid json"})
            pattern = body.get("pattern")
            target = body.get("target")
            if not isinstance(pattern, str) or not pattern or not isinstance(target, str) or not target:
                return self._resp(400, {"error": "invalid subscription"})
            try:
                cur = self.conn.execute(
                    "INSERT INTO subscriptions (owner, pattern, target) VALUES (?, ?, ?)",
                    (claims["sub"], pattern, target),
                )
                self.conn.commit()
                return self._resp(
                    201,
                    {"id": cur.lastrowid, "owner": claims["sub"], "pattern": pattern, "target": target},
                )
            except sqlite3.IntegrityError:
                self.conn.rollback()
                return self._resp(409, {"error": "duplicate subscription"})

        if method == "GET" and path == "/subscriptions":
            rows = self.conn.execute(
                "SELECT id, owner, pattern, target FROM subscriptions WHERE owner = ? ORDER BY id ASC",
                (claims["sub"],),
            ).fetchall()
            return self._resp(
                200,
                [{"id": r[0], "owner": r[1], "pattern": r[2], "target": r[3]} for r in rows],
            )

        if method == "POST" and path == "/publish":
            body = self._read_json(request)
            if not body:
                return self._resp(400, {"error": "invalid json"})
            event_id = body.get("event_id")
            topic = body.get("topic")
            payload = body.get("payload")
            if not isinstance(event_id, str) or not event_id or not isinstance(topic, str) or not topic or not isinstance(payload, dict):
                return self._resp(400, {"error": "invalid event"})
            subs = self.conn.execute(
                "SELECT id, pattern, target FROM subscriptions ORDER BY id ASC"
            ).fetchall()
            delivered = failed = skipped = 0
            event = {"id": event_id, "topic": topic, "payload": payload}
            for sub_id, pattern, target in subs:
                if not _matches(pattern, topic):
                    continue
                if self.conn.execute(
                    "SELECT 1 FROM deliveries WHERE sub_id = ? AND event_id = ?",
                    (sub_id, event_id),
                ).fetchone() is not None:
                    skipped += 1
                    continue
                try:
                    self.deliver_fn(target, event)
                    self.conn.execute(
                        "INSERT INTO deliveries (sub_id, event_id, topic, status) VALUES (?, ?, ?, 'delivered')",
                        (sub_id, event_id, topic),
                    )
                    delivered += 1
                except Exception as exc:
                    self.conn.execute(
                        "INSERT INTO dead_letters (sub_id, event_id, topic, payload_json, error) VALUES (?, ?, ?, ?, ?)",
                        (sub_id, event_id, topic, json.dumps(payload), str(exc)),
                    )
                    failed += 1
            self.conn.commit()
            return self._resp(200, {"delivered": delivered, "failed": failed, "skipped": skipped})

        if method == "GET" and path == "/stats":
            return self._resp(200, self.stats())

        return self._resp(404, {"error": "not found"})
```

## Starter: guided

```diff
-            "dead_letters": self.conn.execute("SELECT COUNT(*) FROM dead_letters").fetchone()[0],
+            # Does every failed attempt have its own event ID?
+            "dead_letters": self.conn.execute("SELECT COUNT(DISTINCT event_id) FROM dead_letters").fetchone()[0],
```

## Starter: standard

```python
    def stats(self):
        return {
            "subscriptions": self.conn.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0],
            "delivered": 0,
            "dead_letters": 0,
        }
```

## Starter: challenge

```python
    def stats(self):
        pass
```

## Checks

```python
import base64 as _b64, hashlib as _hl, hmac as _hm, json as _json, sqlite3 as _sq

SECRET = "capstone-secret"

def _tok(sub, role="operator", exp=5000):
    raw = _json.dumps({"sub": sub, "role": role, "exp": exp}, sort_keys=True, separators=(",", ":")).encode()
    p = _b64.urlsafe_b64encode(raw).decode().rstrip("=")
    s = _hm.new(SECRET.encode(), p.encode(), _hl.sha256).hexdigest()
    return f"{p}.{s}"

sent = []
def _deliver(target, ev):
    if target == "broken-hook":
        raise RuntimeError("unreachable")
    sent.append((target, ev))

conn = _sq.connect(":memory:")
broker = get("OutpostBroker")(conn, SECRET, _deliver, now_fn=lambda: 1000)
mara = _tok("mara")
ines = _tok("ines")

def _call(method, path, body=None, token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    r = broker.handle({"method": method, "path": path, "headers": h, "body": "" if body is None else _json.dumps(body)})
    return r["status"], _json.loads(r["body"])

expect("stats need authentication", lambda: _call("GET", "/stats")[0], 401)
expect("empty broker", lambda: _call("GET", "/stats", token=mara), (200, {"subscriptions": 0, "delivered": 0, "dead_letters": 0}))
expect("unauthenticated POST /subscriptions returns 401", lambda: _call("POST", "/subscriptions", {"pattern": "weather.*", "target": "fleet"})[0], 401)
expect("Mara subscribes to weather.*", lambda: _call("POST", "/subscriptions", {"pattern": "weather.*", "target": "fleet"}, token=mara), (201, {"id": 1, "owner": "mara", "pattern": "weather.*", "target": "fleet"}))
expect("duplicate subscription returns 409", lambda: _call("POST", "/subscriptions", {"pattern": "weather.*", "target": "fleet"}, token=mara)[0], 409)
expect("Ines subscribes a failing hook to weather.wind", lambda: _call("POST", "/subscriptions", {"pattern": "weather.wind", "target": "broken-hook"}, token=ines)[0], 201)
expect("GET /subscriptions only returns caller's own", lambda: len(_call("GET", "/subscriptions", token=mara)[1]), 1)

expect(
    "POST /publish fans out, delivers healthy, dead-letters broken",
    lambda: _call("POST", "/publish", {"event_id": "e1", "topic": "weather.wind", "payload": {"kph": 90}}, token=mara),
    (200, {"delivered": 1, "failed": 1, "skipped": 0}),
)
expect("dead_letters table recorded broken-hook", lambda: conn.execute("SELECT COUNT(*) FROM dead_letters").fetchone()[0], 1)
expect(
    "re-publishing e1 skips already-delivered subscription",
    lambda: _call("POST", "/publish", {"event_id": "e1", "topic": "weather.wind", "payload": {"kph": 90}}, token=mara),
    (200, {"delivered": 0, "failed": 1, "skipped": 1}),
)
expect("counts reflect deliveries and retries", lambda: _call("GET", "/stats", token=ines), (200, {"subscriptions": 2, "delivered": 1, "dead_letters": 2}))
```

## Hidden checks

```python
expect("invalid payload (not dict) returns 400", lambda: _call("POST", "/publish", {"event_id": "e2", "topic": "a.b", "payload": "bad"}, token=mara)[0], 400)
expect("non-matching topic delivers 0", lambda: _call("POST", "/publish", {"event_id": "e3", "topic": "supply.low", "payload": {}}, token=mara), (200, {"delivered": 0, "failed": 0, "skipped": 0}))
expect("unknown route returns 404", lambda: _call("GET", "/unknown", token=mara)[0], 404)
conn.execute("INSERT INTO deliveries (sub_id,event_id,topic,status) VALUES (1,'e4','weather.wind','pending')")
conn.execute("DELETE FROM dead_letters")
conn.commit()
broker = get("OutpostBroker")(conn, SECRET, _deliver, now_fn=lambda: 1000)
expect("reopened broker reads current state and counts only deliveries", lambda: _call("GET", "/stats", token=mara), (200, {"subscriptions": 2, "delivered": 1, "dead_letters": 0}))
```

## Solution

```python
    def stats(self):
        return {
            "subscriptions": self.conn.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0],
            "delivered": self.conn.execute("SELECT COUNT(*) FROM deliveries WHERE status = 'delivered'").fetchone()[0],
            "dead_letters": self.conn.execute("SELECT COUNT(*) FROM dead_letters").fetchone()[0],
        }
```

## Restored

The operators can see the delivery backlog. Their next request adds quiet hours, so the report will need to distinguish suppressed alerts from successful ones.

## Explain

The guided starter counts dead letters with `COUNT(DISTINCT event_id)`. Why does that report `1` instead of `2` after the publisher retries `e1`?

Model answer: Each failed attempt inserts its own dead letter. The broken hook failed `e1` twice, so there are two rows that share one event ID. `DISTINCT` collapses them into one and hides a failure that still needs attention.

1. (correct) Both failed attempts at `e1` left a row, and the two rows share one event ID.
2. `DISTINCT` drops rows whose error message repeats.
   Why not: `COUNT(DISTINCT event_id)` compares only event IDs. The error text plays no part.
3. The retry overwrites the first dead letter, so there is only one row anyway.
   Why not: `dead_letters` has no unique constraint. Every failure inserts a new row.
4. The one successful delivery cancels one of the failures.
   Why not: Deliveries are stored in a separate table and never touch the dead letter count.
