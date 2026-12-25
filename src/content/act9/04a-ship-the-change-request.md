---
id: ship-the-change-request
title: Ship the change request
system: Change order
symbol: controller
scene: tests
skills: architecture, sql, api-design, auth, reliability, debugging
assessment: true
---

## Briefing

**Change request CR-41, from valley operations**

Night crews are being paged for routine weather updates. Let each subscription set quiet hours, but storms and other emergencies must still get through. Give admins a way to replay dead letters once a target recovers, and show suppressed alerts on the stats endpoint. The broker is live. Existing subscriptions, delivery history and v1 callers can't break.

The starter is the working v1 `OutpostBroker`, already connected to a v1 database. How you split the work and change the schema is up to you.

This is the independent mission for Act IX. Hints unlock after your second submission.

## Objective

Ship CR-41 against the acceptance criteria below.

**Existing data and callers**

- A database created by v1 opens without errors. Its rows stay, and older subscriptions report `"quiet_start": null` and `"quiet_end": null`.
- A v1 request that sends none of the new fields behaves exactly as it does now. Keep existing response fields and add the new fields below.

**Quiet hours**

- `POST /subscriptions` accepts optional `"quiet_start"` and `"quiet_end"`. Send both as whole hours from `0` to `23`, leave both out, or set both to `null`. Anything else gets `400`, including only one of the two or an hour of `25`.
- `POST /subscriptions` and `GET /subscriptions` both return `"quiet_start"` and `"quiet_end"` for each subscription.
- The current hour is `(now_fn() // 3600) % 24`. A window covers its start hour and stops before its end hour: `9` to `17` is quiet from 09:00 up to 17:00, and `22` to `6` runs past midnight until 06:00. A window whose start equals its end is never quiet.
- `POST /publish` accepts an optional `"priority"` of `"normal"` (the default) or `"emergency"`. Any other value gets `400`.
- During a subscription's quiet hours, a normal event isn't sent to its target. Record it as suppressed. It isn't queued to send later. An emergency event is always sent.
- `POST /publish` returns `{"delivered", "failed", "skipped", "suppressed"}`. Publishing the same event again counts a suppressed subscription as `skipped`, as it does for a delivered one.

**Dead-letter replay**

- `POST /dead-letters/replay` returns `401` without a valid token and `403` unless the token's `role` is `"admin"`.
- Replay goes through the dead letters, oldest first. A dead letter gets no special treatment: replay follows the same rules as `/publish`.
  - If the subscription already has this event, delivered or suppressed, remove the letter without sending it. It doesn't count as replayed.
  - Otherwise, a normal letter whose subscription is in its quiet hours stays in the queue. Don't send it or change its error.
  - Send every other letter. An emergency is always sent, so a dead letter has to remember its event's priority. Letters stored by v1 count as normal.
- Replay sends `{"id", "topic", "payload"}` to the subscription's target, the same shape `/publish` sends.
- A letter that now succeeds leaves the queue and counts as delivered once. A letter that fails again stays in the queue with its latest error.
- It returns `200` with `{"replayed": int, "remaining": int}`: letters sent successfully this time, and letters still in the queue.

**Stats**

- `GET /stats` returns `200` with `{"subscriptions", "delivered", "suppressed", "dead_letters"}`. Each count comes from the database, so it's still right after the broker restarts.

## Concept

A change request on a live service asks two questions at once: what should the new behaviour be, and how do you get there without hurting what's already running?

- **Migrations run against real data.** The schema you add has to work on a fresh database and on a v1 one, and running the code twice mustn't fail.
- **New fields default to the old behaviour.** A caller that has never heard of quiet hours or priority should see no difference.
- **Operational endpoints need their own permission.** Signing in isn't enough to replay every failed delivery in the valley.

Choose your own order. One way is to make the v1 database open cleanly first, then add each feature on top with the checks staying green.

## Hints

1. `PRAGMA table_info(table_name)` lists a table's current columns, so `__init__` can add only the columns that are missing.
2. Write the quiet-hours test as a small helper that takes the hour, start and end. Handle the window that doesn't cross midnight, the one that does, and the case where either end is `None`.
3. For replay, read each dead letter together with its subscription's target and quiet hours. Check for an existing delivery inside the loop, because an earlier letter may have just delivered the same event. Only after a successful send should you remove the letter and record the delivery.

## Starter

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


    def stats(self):
        return {
            "subscriptions": self.conn.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0],
            "delivered": self.conn.execute("SELECT COUNT(*) FROM deliveries WHERE status = 'delivered'").fetchone()[0],
            "dead_letters": self.conn.execute("SELECT COUNT(*) FROM dead_letters").fetchone()[0],
        }
```

## Checks

```python
import base64 as _b64, hashlib as _hl, hmac as _hm, json as _json, sqlite3 as _sq

SECRET = "grad-secret"

def _tok(sub, role="operator", exp=100_000_000):
    raw = _json.dumps({"sub": sub, "role": role, "exp": exp}, sort_keys=True, separators=(",", ":")).encode()
    p = _b64.urlsafe_b64encode(raw).decode().rstrip("=")
    s = _hm.new(SECRET.encode(), p.encode(), _hl.sha256).hexdigest()
    return f"{p}.{s}"

# Pre-populate an existing v1 database BEFORE constructing OutpostBroker!
conn = _sq.connect(":memory:")
conn.execute("CREATE TABLE subscriptions (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, pattern TEXT NOT NULL, target TEXT NOT NULL, UNIQUE(owner, pattern, target))")
conn.execute("CREATE TABLE deliveries (id INTEGER PRIMARY KEY AUTOINCREMENT, sub_id INTEGER NOT NULL, event_id TEXT NOT NULL, topic TEXT NOT NULL, status TEXT NOT NULL, UNIQUE(sub_id, event_id))")
conn.execute("CREATE TABLE dead_letters (id INTEGER PRIMARY KEY AUTOINCREMENT, sub_id INTEGER NOT NULL, event_id TEXT NOT NULL, topic TEXT NOT NULL, payload_json TEXT NOT NULL, error TEXT NOT NULL)")
conn.execute("INSERT INTO subscriptions (owner, pattern, target) VALUES ('mara', 'weather.*', 'legacy-hook')")
conn.execute("INSERT INTO deliveries (sub_id, event_id, topic, status) VALUES (1, 'old-1', 'weather.wind', 'delivered')")
conn.commit()

fail_target = [True]
delivered_log = []
sent_events = []
def _deliver(target, ev):
    if target == "flaky" and fail_target[0]:
        raise RuntimeError("down")
    delivered_log.append((target, ev["id"]))
    sent_events.append(ev)

# Hour 23 (23 * 3600 = 82800) — inside midnight-wrapping quiet hours 22..6!
clock = [23 * 3600]
broker = get("OutpostBroker")(conn, SECRET, _deliver, now_fn=lambda: clock[0])
mara = _tok("mara", "operator")
admin = _tok("chief", "admin")

def _call(method, path, body=None, token=None):
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    r = broker.handle({"method": method, "path": path, "headers": h, "body": "" if body is None else _json.dumps(body)})
    return r["status"], _json.loads(r["body"])

expect("migrated v1 subscription keeps existing data with None quiet hours", lambda: _call("GET", "/subscriptions", token=mara), (200, [{"id": 1, "owner": "mara", "pattern": "weather.*", "target": "legacy-hook", "quiet_start": None, "quiet_end": None}]))
expect("subscribe with midnight-wrapping quiet hours 22..6", lambda: _call("POST", "/subscriptions", {"pattern": "weather.*", "target": "night-pager", "quiet_start": 22, "quiet_end": 6}, token=mara)[0], 201)
expect(
    "normal publish at hour 23 delivers to legacy-hook and suppresses night-pager",
    lambda: _call("POST", "/publish", {"event_id": "e1", "topic": "weather.snow", "payload": {"cm": 5}}, token=mara),
    (200, {"delivered": 1, "failed": 0, "skipped": 0, "suppressed": 1}),
)
expect(
    "emergency publish at hour 23 bypasses quiet hours and delivers to both",
    lambda: _call("POST", "/publish", {"event_id": "e2", "topic": "weather.storm", "payload": {"kph": 120}, "priority": "emergency"}, token=mara),
    (200, {"delivered": 2, "failed": 0, "skipped": 0, "suppressed": 0}),
)

# Add flaky subscriber, trigger DLQ, verify 403 for operator and 200 replay for admin
_call("POST", "/subscriptions", {"pattern": "supply.*", "target": "flaky"}, token=mara)
expect("flaky subscriber dead-letters while down", lambda: _call("POST", "/publish", {"event_id": "s1", "topic": "supply.low", "payload": {"sku": "FUEL"}}, token=mara), (200, {"delivered": 0, "failed": 1, "skipped": 0, "suppressed": 0}))
expect("non-admin cannot replay dead letters (403)", lambda: _call("POST", "/dead-letters/replay", {}, token=mara)[0], 403)

fail_target[0] = False
expect("admin replays dead letter cleanly", lambda: _call("POST", "/dead-letters/replay", {}, token=admin), (200, {"replayed": 1, "remaining": 0}))

# Stats check: 3 subs, 5 delivered (old-1 + e1 legacy + e2 legacy + e2 night + replayed s1), 1 suppressed (e1 night), 0 dead_letters
expect(
    "GET /stats reports accurate live counts",
    lambda: _call("GET", "/stats", token=mara),
    (200, {"subscriptions": 3, "delivered": 5, "suppressed": 1, "dead_letters": 0}),
)
```

## Hidden checks

```python
# Reopening the broker must preserve suppressions and must not redeliver a retry.
broker = get("OutpostBroker")(conn, SECRET, _deliver, now_fn=lambda: clock[0])
expect("Stats survive a restart", lambda: _call("GET", "/stats", token=mara),
       (200, {"subscriptions": 3, "delivered": 5, "suppressed": 1, "dead_letters": 0}))
expect("Both delivered and suppressed subscriptions skip a repeated event",
       lambda: _call("POST", "/publish", {"event_id": "e1", "topic": "weather.snow", "payload": {"cm": 5}}, token=mara),
       (200, {"delivered": 0, "failed": 0, "skipped": 2, "suppressed": 0}))
expect("Suppressed alerts never reach the target", lambda: ("night-pager", "e1") in delivered_log, False)
expect("Emergency alerts reach the quiet target once", lambda: delivered_log.count(("night-pager", "e2")), 1)

# A failed replay should keep the entry so an admin can retry later.
fail_target[0] = True
expect("Record another failed delivery", lambda: _call("POST", "/publish", {"event_id": "s2", "topic": "supply.low", "payload": {}}, token=mara)[1]["failed"], 1)
expect("Keep the dead letter while its target is down",
       lambda: _call("POST", "/dead-letters/replay", {}, token=admin),
       (200, {"replayed": 0, "remaining": 1}))
fail_target[0] = False
expect("Retry the retained letter after recovery",
       lambda: _call("POST", "/dead-letters/replay", {}, token=admin),
       (200, {"replayed": 1, "remaining": 0}))
expect("Delivery reached the recovered target once", lambda: delivered_log.count(("flaky", "s2")), 1)

# Two letters: the latest error is kept, and a replay sends the oldest first.
fail_target[0] = True
for event_id in ("s3", "s4"):
    _call("POST", "/publish", {"event_id": event_id, "topic": "supply.low", "payload": {"sku": event_id}}, token=mara)
conn.execute("UPDATE dead_letters SET error = 'an older error'")
conn.commit()
_call("POST", "/dead-letters/replay", {}, token=admin)
expect("A failed replay stores the latest error", lambda: [r[0] for r in conn.execute("SELECT error FROM dead_letters ORDER BY id")], ["down", "down"])
fail_target[0] = False
sent_events.clear()
_call("POST", "/dead-letters/replay", {}, token=admin)
expect("Replay sends the oldest letter first, in the shape publish uses", lambda: sent_events,
       [{"id": "s3", "topic": "supply.low", "payload": {"sku": "s3"}}, {"id": "s4", "topic": "supply.low", "payload": {"sku": "s4"}}])

# Two letters for one event, then a publish that gets through: nothing is left to send.
for _ in range(2):
    fail_target[0] = True
    _call("POST", "/publish", {"event_id": "s5", "topic": "supply.low", "payload": {}}, token=mara)
fail_target[0] = False
_call("POST", "/publish", {"event_id": "s5", "topic": "supply.low", "payload": {}}, token=mara)
expect("Replay removes letters whose event was delivered since", lambda: _call("POST", "/dead-letters/replay", {}, token=admin),
       (200, {"replayed": 0, "remaining": 0}))
expect("An event delivered by a later publish isn't sent again", lambda: delivered_log.count(("flaky", "s5")), 1)
fail_target[0] = True
for _ in range(2):
    _call("POST", "/publish", {"event_id": "s6", "topic": "supply.low", "payload": {}}, token=mara)
fail_target[0] = False
expect("Two letters for one event are one replay", lambda: _call("POST", "/dead-letters/replay", {}, token=admin),
       (200, {"replayed": 1, "remaining": 0}))
expect("Two letters for one event reach the target once", lambda: delivered_log.count(("flaky", "s6")), 1)

# Quiet hours apply to a replay too, and emergencies still get through.
_quiet = _sq.connect(":memory:")
for _table in ("subscriptions", "deliveries", "dead_letters"):
    _quiet.execute({
        "subscriptions": "CREATE TABLE subscriptions (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, pattern TEXT NOT NULL, target TEXT NOT NULL, UNIQUE(owner, pattern, target))",
        "deliveries": "CREATE TABLE deliveries (id INTEGER PRIMARY KEY AUTOINCREMENT, sub_id INTEGER NOT NULL, event_id TEXT NOT NULL, topic TEXT NOT NULL, status TEXT NOT NULL, UNIQUE(sub_id, event_id))",
        "dead_letters": "CREATE TABLE dead_letters (id INTEGER PRIMARY KEY AUTOINCREMENT, sub_id INTEGER NOT NULL, event_id TEXT NOT NULL, topic TEXT NOT NULL, payload_json TEXT NOT NULL, error TEXT NOT NULL)",
    }[_table])
_quiet.execute("INSERT INTO subscriptions (owner, pattern, target) VALUES ('mara', 'legacy.*', 'old-desk')")
_quiet.execute("INSERT INTO dead_letters (sub_id, event_id, topic, payload_json, error) VALUES (1, 'v1-1', 'legacy.note', '{}', 'v1 error')")
_quiet.commit()
_hour = [12 * 3600]
_down = [True]
_sent = []
def _deliver_quiet(target, ev):
    if _down[0]:
        raise RuntimeError("no answer")
    _sent.append(ev["id"])
_night = get("OutpostBroker")(_quiet, SECRET, _deliver_quiet, now_fn=lambda: _hour[0])
def _ask(path, body, token):
    r = _night.handle({"method": "POST", "path": path, "headers": {"Authorization": f"Bearer {token}"}, "body": _json.dumps(body)})
    return r["status"], _json.loads(r["body"])
_ask("/subscriptions", {"pattern": "night.*", "target": "pager", "quiet_start": 22, "quiet_end": 6}, mara)
_ask("/publish", {"event_id": "n1", "topic": "night.snow", "payload": {}}, mara)
_ask("/publish", {"event_id": "n2", "topic": "night.storm", "payload": {}, "priority": "emergency"}, mara)
_down[0] = False
_hour[0] = 23 * 3600
expect("Replay at 23:00 sends the v1 letter and the emergency, and keeps the normal letter", lambda: (_ask("/dead-letters/replay", {}, admin), list(_sent)),
       ((200, {"replayed": 2, "remaining": 1}), ["v1-1", "n2"]))
expect("A letter held for quiet hours keeps its error", lambda: [tuple(r) for r in _quiet.execute("SELECT event_id, error FROM dead_letters")], [("n1", "no answer")])
_hour[0] = 6 * 3600
expect("The held letter is sent once quiet hours end", lambda: (_ask("/dead-letters/replay", {}, admin), list(_sent)),
       ((200, {"replayed": 1, "remaining": 0}), ["v1-1", "n2", "n1"]))

# Outside quiet hours (hour 10): night-pager receives normal events
clock[0] = 10 * 3600
expect(
    "normal event at hour 10 delivers to night-pager too",
    lambda: _call("POST", "/publish", {"event_id": "e3", "topic": "weather.clear", "payload": {}}, token=mara),
    (200, {"delivered": 2, "failed": 0, "skipped": 0, "suppressed": 0}),
)

# Validation checks
expect("invalid priority returns 400", lambda: _call("POST", "/publish", {"event_id": "e4", "topic": "weather.a", "payload": {}, "priority": "urgent"}, token=mara)[0], 400)
expect("invalid quiet_start=25 returns 400", lambda: _call("POST", "/subscriptions", {"pattern": "a.*", "target": "t", "quiet_start": 25, "quiet_end": 6}, token=mara)[0], 400)
expect("half-specified quiet hours returns 400", lambda: _call("POST", "/subscriptions", {"pattern": "a.*", "target": "t", "quiet_start": 22}, token=mara)[0], 400)
day_status, day_sub = _call("POST", "/subscriptions", {"pattern": "day.*", "target": "desk", "quiet_start": 9, "quiet_end": 17}, token=mara)
expect("subscribing returns the quiet hours 09 to 17", lambda: (day_status, day_sub.get("quiet_start"), day_sub.get("quiet_end")), (201, 9, 17))
expect("equal boundaries turn quiet hours off", lambda: _call("POST", "/subscriptions", {"pattern": "always.*", "target": "desk", "quiet_start": 9, "quiet_end": 9}, token=mara)[0], 201)
expect("normal events arrive when quiet hours are disabled", lambda: _call("POST", "/publish", {"event_id": "always-1", "topic": "always.alert", "payload": {}}, token=mara),
       (200, {"delivered": 1, "failed": 0, "skipped": 0, "suppressed": 0}))
for hour, priority, suppressed in [(9, "normal", 1), (12, "normal", 1), (12, "emergency", 0), (17, "normal", 0)]:
    clock[0] = hour * 3600
    event = {"event_id": f"day-{hour}-{priority}", "topic": "day.alert", "payload": {}, "priority": priority}
    expect(f"{priority} at {hour}:00 during a 09 to 17 schedule", lambda: _call("POST", "/publish", event, token=mara),
           (200, {"delivered": 1 - suppressed, "failed": 0, "skipped": 0, "suppressed": suppressed}))
```

## Solution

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


def _in_quiet_hours(hour, start, end):
    if start is None or end is None:
        return False
    if start < end:
        return start <= hour < end
    if start > end:
        return hour >= start or hour < end
    return False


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
                quiet_start INTEGER,
                quiet_end INTEGER,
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
                priority TEXT NOT NULL DEFAULT 'normal',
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
        sub_cols = {r[1] for r in self.conn.execute("PRAGMA table_info(subscriptions)").fetchall()}
        if "quiet_start" not in sub_cols:
            self.conn.execute("ALTER TABLE subscriptions ADD COLUMN quiet_start INTEGER")
        if "quiet_end" not in sub_cols:
            self.conn.execute("ALTER TABLE subscriptions ADD COLUMN quiet_end INTEGER")
        del_cols = {r[1] for r in self.conn.execute("PRAGMA table_info(deliveries)").fetchall()}
        if "priority" not in del_cols:
            self.conn.execute("ALTER TABLE deliveries ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'")
        letter_cols = {r[1] for r in self.conn.execute("PRAGMA table_info(dead_letters)").fetchall()}
        if "priority" not in letter_cols:
            self.conn.execute("ALTER TABLE dead_letters ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'")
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
            qs = body.get("quiet_start")
            qe = body.get("quiet_end")
            if not isinstance(pattern, str) or not pattern or not isinstance(target, str) or not target:
                return self._resp(400, {"error": "invalid subscription"})
            if (qs is None) != (qe is None):
                return self._resp(400, {"error": "quiet_start and quiet_end must both be set"})
            if qs is not None:
                if (
                    isinstance(qs, bool)
                    or isinstance(qe, bool)
                    or not isinstance(qs, int)
                    or not isinstance(qe, int)
                    or not (0 <= qs <= 23)
                    or not (0 <= qe <= 23)
                ):
                    return self._resp(400, {"error": "quiet hours must be 0..23"})
            try:
                cur = self.conn.execute(
                    "INSERT INTO subscriptions (owner, pattern, target, quiet_start, quiet_end) VALUES (?, ?, ?, ?, ?)",
                    (claims["sub"], pattern, target, qs, qe),
                )
                self.conn.commit()
                return self._resp(
                    201,
                    {
                        "id": cur.lastrowid,
                        "owner": claims["sub"],
                        "pattern": pattern,
                        "target": target,
                        "quiet_start": qs,
                        "quiet_end": qe,
                    },
                )
            except sqlite3.IntegrityError:
                self.conn.rollback()
                return self._resp(409, {"error": "duplicate subscription"})

        if method == "GET" and path == "/subscriptions":
            rows = self.conn.execute(
                "SELECT id, owner, pattern, target, quiet_start, quiet_end FROM subscriptions WHERE owner = ? ORDER BY id ASC",
                (claims["sub"],),
            ).fetchall()
            return self._resp(
                200,
                [
                    {
                        "id": r[0],
                        "owner": r[1],
                        "pattern": r[2],
                        "target": r[3],
                        "quiet_start": r[4],
                        "quiet_end": r[5],
                    }
                    for r in rows
                ],
            )

        if method == "POST" and path == "/publish":
            body = self._read_json(request)
            if not body:
                return self._resp(400, {"error": "invalid json"})
            event_id = body.get("event_id")
            topic = body.get("topic")
            payload = body.get("payload")
            priority = body.get("priority", "normal")
            if (
                not isinstance(event_id, str)
                or not event_id
                or not isinstance(topic, str)
                or not topic
                or not isinstance(payload, dict)
                or priority not in ("normal", "emergency")
            ):
                return self._resp(400, {"error": "invalid event"})
            hour = (self.now_fn() // 3600) % 24
            subs = self.conn.execute(
                "SELECT id, pattern, target, quiet_start, quiet_end FROM subscriptions ORDER BY id ASC"
            ).fetchall()
            delivered = failed = skipped = suppressed = 0
            event = {"id": event_id, "topic": topic, "payload": payload}
            for sub_id, pattern, target, qs, qe in subs:
                if not _matches(pattern, topic):
                    continue
                if self.conn.execute(
                    "SELECT 1 FROM deliveries WHERE sub_id = ? AND event_id = ?",
                    (sub_id, event_id),
                ).fetchone() is not None:
                    skipped += 1
                    continue
                if priority != "emergency" and _in_quiet_hours(hour, qs, qe):
                    self.conn.execute(
                        "INSERT INTO deliveries (sub_id, event_id, topic, status, priority) VALUES (?, ?, ?, 'suppressed', ?)",
                        (sub_id, event_id, topic, priority),
                    )
                    suppressed += 1
                    continue
                try:
                    self.deliver_fn(target, event)
                    self.conn.execute(
                        "INSERT INTO deliveries (sub_id, event_id, topic, status, priority) VALUES (?, ?, ?, 'delivered', ?)",
                        (sub_id, event_id, topic, priority),
                    )
                    delivered += 1
                except Exception as exc:
                    self.conn.execute(
                        "INSERT INTO dead_letters (sub_id, event_id, topic, payload_json, error, priority) VALUES (?, ?, ?, ?, ?, ?)",
                        (sub_id, event_id, topic, json.dumps(payload), str(exc), priority),
                    )
                    failed += 1
            self.conn.commit()
            return self._resp(
                200,
                {"delivered": delivered, "failed": failed, "skipped": skipped, "suppressed": suppressed},
            )

        if method == "POST" and path == "/dead-letters/replay":
            if claims.get("role") != "admin":
                return self._resp(403, {"error": "forbidden"})
            rows = self.conn.execute(
                """
                SELECT d.id, d.sub_id, d.event_id, d.topic, d.payload_json, d.priority,
                       s.target, s.quiet_start, s.quiet_end
                FROM dead_letters d
                INNER JOIN subscriptions s ON s.id = d.sub_id
                ORDER BY d.id ASC
                """
            ).fetchall()
            hour = (self.now_fn() // 3600) % 24
            replayed = 0
            remaining = 0
            for dl_id, sub_id, event_id, topic, payload_json, priority, target, qs, qe in rows:
                if self.conn.execute(
                    "SELECT 1 FROM deliveries WHERE sub_id = ? AND event_id = ?",
                    (sub_id, event_id),
                ).fetchone() is not None:
                    self.conn.execute("DELETE FROM dead_letters WHERE id = ?", (dl_id,))
                    continue
                if priority != "emergency" and _in_quiet_hours(hour, qs, qe):
                    remaining += 1
                    continue
                event = {"id": event_id, "topic": topic, "payload": json.loads(payload_json)}
                try:
                    self.deliver_fn(target, event)
                    self.conn.execute(
                        "INSERT INTO deliveries (sub_id, event_id, topic, status, priority) VALUES (?, ?, ?, 'delivered', ?)",
                        (sub_id, event_id, topic, priority),
                    )
                    self.conn.execute("DELETE FROM dead_letters WHERE id = ?", (dl_id,))
                    replayed += 1
                except Exception as exc:
                    self.conn.execute("UPDATE dead_letters SET error = ? WHERE id = ?", (str(exc), dl_id))
                    remaining += 1
            self.conn.commit()
            return self._resp(200, {"replayed": replayed, "remaining": remaining})

        if method == "GET" and path == "/stats":
            return self._resp(200, self.stats())

        return self._resp(404, {"error": "not found"})


    def stats(self):
        return {
            "subscriptions": self.conn.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0],
            "delivered": self.conn.execute("SELECT COUNT(*) FROM deliveries WHERE status = 'delivered'").fetchone()[0],
            "suppressed": self.conn.execute("SELECT COUNT(*) FROM deliveries WHERE status = 'suppressed'").fetchone()[0],
            "dead_letters": self.conn.execute("SELECT COUNT(*) FROM dead_letters").fetchone()[0],
        }
```

## Restored

The change request shipped cleanly on top of live data: zero broken callers, quiet hours respected, emergencies always breaking through, and admins able to replay dead letters on demand. Next on the job-ready route is The open field. You’ll choose the brief and ship your own tool there.

## Explain

Replay sends the alert first, then removes the dead letter and commits. Suppose the broker crashes after the send but before the commit. What happens, and why is this order still the better choice?

Model answer: The removal never committed, so the dead letter is still there and the next replay sends it again. The target may get the alert twice. Removing the letter first would turn the same crash into a lost alert. A duplicate can be recognised by its event `id`, but a lost emergency can't be recovered.

1. The alert is lost, because the send already happened.
   Why not: The dead letter is still stored because its removal never committed. The next replay retries it.
2. (correct) The target may get the alert twice, which is safer than risking that it never arrives.
3. Nothing goes wrong, because the rollback also undoes the send.
   Why not: A rollback only restores database rows. It can't take back a message the target has already received.
