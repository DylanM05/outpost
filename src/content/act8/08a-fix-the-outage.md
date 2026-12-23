---
id: fix-the-outage
title: Fix the outage
system: Incident room
symbol: controller
scene: tests
skills: config, observability, security, reliability, sql
assessment: true
---

## Briefing

Triage traced the first failure to `r-2` on `/orders` and found two logs with exposed credentials. The night crew has written down everything else that looked wrong. The starter includes the completed diagnosis and the service as it runs now. Nothing in the code marks the faults, so match each report to the lines that cause it.

This is an independent mission. Hints unlock after your second submission.

## Objective

Repair `ProductionService(env, conn, files, now_fn=lambda: 1000)`. Leave the supplied `diagnose_incident` function intact. Here's what the crew saw, and how the repaired service must behave.

**Startup**

- "One machine had no `API_SECRET` set, and it started anyway." Raise `ValueError` when the secret is missing or shorter than 16 characters.
- "I can read the real secret in the startup log." Lines in `self.logs` must never hold the raw `API_SECRET` or an `Authorization` value. Write `"[REDACTED]"` in its place.

**Orders**

- "On a fresh database, every order fails." After `start()`, `POST /orders` must work. The table is `orders (id INTEGER PRIMARY KEY AUTOINCREMENT, sku TEXT NOT NULL)`. Calling `start()` twice must be safe and keep existing orders.
- "The router sent us traffic before we could take it, and again while we were closing." `GET /readyz` must answer `503` while the `orders` table doesn't exist or `self.shutting_down` is `True`, and `200` otherwise.

**Requests**

- "Someone downloaded a file that isn't an export." `GET /exports/<name>` may only serve files inside `/srv/exports/`. Answer `400` when the name leads anywhere else. A missing file inside the folder is still a `404`.
- "One client tried thousands of passwords in a minute." Allow each `client_id` 3 `POST /login` requests in any 60 seconds. Answer the next one with `429` and a `Retry-After` header holding a whole number of seconds above 0. An attempt stops counting once 60 seconds have passed. Read the time from `self.now_fn()`.
- "A crash page showed our database password." When a handler raises an unexpected error, answer `500` with the JSON body `{"error": "internal error"}` and nothing about the cause. `GET /crash` raises one on purpose, so you can test this. Leave that route in place.
- "The security scan failed on every page." Every response, errors included, needs the headers `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`.

Repair one report at a time and press Run after each. `/healthz` and the other working answers must stay as they are.

## Concept

A service can be alive before it is ready for orders. Restore the schema, verify the readiness signal and check that the next failure leaves a safe response and a useful log.

## Hints

1. Take the reports in order. For each one, find the line that answers that request, and ask what it does when the input is missing, hostile or too frequent. Two reports are about every response, so look for one place that every response passes through.
2. Check the secret at the top of `__init__`. Create the table in `start()` with `CREATE TABLE IF NOT EXISTS`, and have `/readyz` look for it in `sqlite_master`. For exports, normalize the full path and require it to start with `/srv/exports/`, including the final slash.
3. Keep a `deque` of login times per `client_id`, as in the rate limiter you built. Rename `handle` to `_dispatch`. Write a new `handle` that calls it inside `try`, turns any exception into the safe `500`, and adds both security headers to whatever comes back.

## Provided

```python
from collections import deque
import json
import math
import os


def diagnose_incident(log_lines):
    errors_by_path = {}
    error_count = 0
    first_error_request_id = None
    leaked_secret_count = 0
    for line in log_lines:
        entry = json.loads(line)
        status = entry.get("status", 0)
        if 500 <= status < 600:
            error_count += 1
            path = entry.get("path")
            errors_by_path[path] = errors_by_path.get(path, 0) + 1
            if first_error_request_id is None:
                first_error_request_id = entry.get("request_id")
        fields = list(entry.items())
        headers = entry.get("headers")
        if isinstance(headers, dict):
            fields.extend(headers.items())
        if any(str(key).lower() in ("api_secret", "authorization") and value != "[REDACTED]" for key, value in fields):
            leaked_secret_count += 1
    top_failing_path = min(errors_by_path, key=lambda path: (-errors_by_path[path], path)) if errors_by_path else None
    return {"error_count": error_count, "top_failing_path": top_failing_path, "first_error_request_id": first_error_request_id, "leaked_secret_count": leaked_secret_count}
```

## Starter

```python
class ProductionService:
    def __init__(self, env, conn, files, now_fn=lambda: 1000):
        self.secret = env.get("API_SECRET", "dev-secret")
        self.conn = conn
        self.files = files
        self.now_fn = now_fn
        self.shutting_down = False
        self.logs = []
        self.logs.append(json.dumps({"event": "startup", "api_secret": self.secret}))

    def start(self):
        pass

    def handle(self, request):
        method = request["method"].upper()
        path = request["path"].split("?", 1)[0]

        if method == "GET" and path == "/healthz":
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"status":"alive"}'}

        if method == "GET" and path == "/readyz":
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"status":"ready"}'}

        if method == "POST" and path == "/login":
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"ok":true}'}

        if method == "POST" and path == "/orders":
            body = json.loads(request.get("body", "{}"))
            self.conn.execute("INSERT INTO orders (sku) VALUES (?)", (body["sku"],))
            self.conn.commit()
            return {"status": 201, "headers": {"Content-Type": "application/json"}, "body": json.dumps({"sku": body["sku"]})}

        if method == "GET" and path.startswith("/exports/"):
            filename = path[len("/exports/"):]
            full = os.path.normpath(os.path.join("/srv/exports", filename))
            if full not in self.files:
                return {"status": 404, "headers": {"Content-Type": "application/json"}, "body": '{"error":"not found"}'}
            return {"status": 200, "headers": {"Content-Type": "text/plain"}, "body": self.files[full]}

        if method == "GET" and path == "/crash":
            raise RuntimeError("db_password=supersecret crash")

        return {"status": 404, "headers": {"Content-Type": "application/json"}, "body": '{"error":"not found"}'}
```

## Checks

```python
import json as _json, sqlite3 as _sq

incident_logs = [
    _json.dumps({"request_id": "r-1", "path": "/healthz", "status": 200}),
    _json.dumps({"request_id": "r-2", "path": "/orders", "status": 500, "api_secret": "dev-secret"}),
    _json.dumps({"request_id": "r-3", "path": "/orders", "status": 500, "headers": {"Authorization": "Bearer raw-tok"}}),
    _json.dumps({"request_id": "r-4", "path": "/login", "status": 503, "headers": {"Authorization": "[REDACTED]"}}),
]
expect(
    "diagnose_incident triages errors and secret leaks",
    lambda: get("diagnose_incident")(incident_logs),
    {
        "error_count": 3,
        "top_failing_path": "/orders",
        "first_error_request_id": "r-2",
        "leaked_secret_count": 2,
    },
)

def _rejects_weak_secret():
    try:
        get("ProductionService")({"API_SECRET": "short"}, _sq.connect(":memory:"), {})
        return False
    except ValueError:
        return True

check("rejects missing/short API_SECRET at startup", _rejects_weak_secret, "Raise ValueError when API_SECRET is < 16 chars.")

files = {"/srv/exports/nov.csv": "sku,qty\nFUEL,10", "/etc/passwd": "root:x:0:0"}
clock = [1000]
conn = _sq.connect(":memory:")
svc = get("ProductionService")({"API_SECRET": "prod-secret-0123456789"}, conn, files, now_fn=lambda: clock[0])

check("startup logs never contain raw API_SECRET", lambda: all("prod-secret-0123456789" not in line for line in svc.logs))
expect("/readyz is 503 before start() migrates DB", lambda: svc.handle({"method": "GET", "path": "/readyz", "headers": {}})["status"], 503)
svc.start()
expect("/readyz is 200 after start()", lambda: svc.handle({"method": "GET", "path": "/readyz", "headers": {}})["status"], 200)
expect("POST /orders succeeds after start()", lambda: svc.handle({"method": "POST", "path": "/orders", "headers": {}, "body": '{"sku":"FUEL"}'})["status"], 201)
expect("GET /exports/nov.csv serves allowed file", lambda: svc.handle({"method": "GET", "path": "/exports/nov.csv", "headers": {}})["body"], "sku,qty\nFUEL,10")
expect("GET /exports/../../etc/passwd blocked with 400", lambda: svc.handle({"method": "GET", "path": "/exports/../../etc/passwd", "headers": {}})["status"], 400)

# Rate limit on POST /login (3 per 60s)
for _ in range(3):
    r_ok = svc.handle({"method": "POST", "path": "/login", "headers": {}, "client_id": "attacker"})
    expect("first 3 logins allowed", lambda: r_ok["status"], 200)
r_block = svc.handle({"method": "POST", "path": "/login", "headers": {}, "client_id": "attacker"})
expect("4th login in 60s returns 429 with Retry-After", lambda: (r_block["status"], int(r_block["headers"].get("Retry-After", "0")) > 0), (429, True))

# Crash containment + security headers
def _crash_result():
    response = svc.handle({"method": "GET", "path": "/crash", "headers": {}})
    return response["status"], "supersecret" not in response["body"], _json.loads(response["body"]).get("error")

def _crash_headers():
    headers = svc.handle({"method": "GET", "path": "/crash", "headers": {}})["headers"]
    return headers.get("X-Content-Type-Options"), headers.get("X-Frame-Options")

expect("crash returns safe 500 without leaking exception text", _crash_result, (500, True, "internal error"))
expect("responses carry nosniff and DENY security headers", _crash_headers, ("nosniff", "DENY"))
```

## Hidden checks

```python
expect("a different client can still log in", lambda: svc.handle({"method": "POST", "path": "/login", "client_id": "crew"})["status"], 200)
clock[0] += 60
expect("the window expires", lambda: svc.handle({"method": "POST", "path": "/login", "client_id": "attacker"})["status"], 200)
expect("healthy responses also carry security headers", lambda: svc.handle({"method": "GET", "path": "/healthz"})["headers"].get("X-Frame-Options"), "DENY")

# Graceful shutdown makes /readyz 503
svc.shutting_down = True
expect("/readyz returns 503 when shutting_down is True", lambda: svc.handle({"method": "GET", "path": "/readyz", "headers": {}})["status"], 503)

# Sibling directory traversal blocked
files["/srv/exports-secret/leak.txt"] = "secret"
expect("sibling directory escape blocked with 400", lambda: svc.handle({"method": "GET", "path": "/exports/../exports-secret/leak.txt", "headers": {}})["status"], 400)

# start() is idempotent
check("calling start() twice succeeds", lambda: (svc.start(), True)[1])
```

## Solution

```python
class ProductionService:
    def __init__(self, env, conn, files, now_fn=lambda: 1000):
        secret = str(env.get("API_SECRET", "")).strip()
        if len(secret) < 16:
            raise ValueError("API_SECRET must be at least 16 characters")
        self.secret = secret
        self.conn = conn
        self.files = files
        self.now_fn = now_fn
        self.shutting_down = False
        self.logs = []
        self._login_windows = {}
        self.logs.append(json.dumps({"event": "startup", "api_secret": "[REDACTED]"}))

    def start(self):
        self.conn.execute(
            "CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, sku TEXT NOT NULL)"
        )
        self.conn.commit()

    def _allow_login(self, client_id):
        now = self.now_fn()
        q = self._login_windows.setdefault(client_id, deque())
        while q and q[0] <= now - 60:
            q.popleft()
        if len(q) < 3:
            q.append(now)
            return (True, 0)
        return (False, max(1, math.ceil((q[0] + 60) - now)))

    def _with_security_headers(self, resp):
        headers = dict(resp.get("headers", {}))
        headers["X-Content-Type-Options"] = "nosniff"
        headers["X-Frame-Options"] = "DENY"
        return {"status": resp["status"], "headers": headers, "body": resp.get("body", "")}

    def _dispatch(self, request):
        method = request["method"].upper()
        path = request["path"].split("?", 1)[0]

        if method == "GET" and path == "/healthz":
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"status":"alive"}'}

        if method == "GET" and path == "/readyz":
            if self.shutting_down:
                return {"status": 503, "headers": {"Content-Type": "application/json"}, "body": '{"status":"shutting_down"}'}
            try:
                existing = {
                    r[0]
                    for r in self.conn.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
            except Exception:
                return {"status": 503, "headers": {"Content-Type": "application/json"}, "body": '{"status":"db_unavailable"}'}
            if "orders" not in existing:
                return {"status": 503, "headers": {"Content-Type": "application/json"}, "body": '{"status":"not_ready"}'}
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"status":"ready"}'}

        if method == "POST" and path == "/login":
            allowed, retry_after = self._allow_login(request.get("client_id", "anon"))
            if not allowed:
                return {
                    "status": 429,
                    "headers": {"Content-Type": "application/json", "Retry-After": str(retry_after)},
                    "body": '{"error":"rate limited"}',
                }
            return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"ok":true}'}

        if method == "POST" and path == "/orders":
            body = json.loads(request.get("body", "{}"))
            self.conn.execute("INSERT INTO orders (sku) VALUES (?)", (body["sku"],))
            self.conn.commit()
            return {"status": 201, "headers": {"Content-Type": "application/json"}, "body": json.dumps({"sku": body["sku"]})}

        if method == "GET" and path.startswith("/exports/"):
            filename = path[len("/exports/"):]
            if not filename or filename.startswith(("/", "\\")) or "\x00" in filename:
                return {"status": 400, "headers": {"Content-Type": "application/json"}, "body": '{"error":"invalid path"}'}
            full = os.path.normpath(os.path.join("/srv/exports", filename))
            if not full.startswith("/srv/exports/"):
                return {"status": 400, "headers": {"Content-Type": "application/json"}, "body": '{"error":"invalid path"}'}
            if full not in self.files:
                return {"status": 404, "headers": {"Content-Type": "application/json"}, "body": '{"error":"not found"}'}
            return {"status": 200, "headers": {"Content-Type": "text/plain"}, "body": self.files[full]}

        if method == "GET" and path == "/crash":
            raise RuntimeError("db_password=supersecret crash")

        return {"status": 404, "headers": {"Content-Type": "application/json"}, "body": '{"error":"not found"}'}

    def handle(self, request):
        try:
            resp = self._dispatch(request)
        except Exception:
            resp = {
                "status": 500,
                "headers": {"Content-Type": "application/json"},
                "body": '{"error":"internal error"}',
            }
        return self._with_security_headers(resp)
```

## Restored

The outage is resolved, secrets are scrubbed, migrations gate readiness, exports stay inside `/srv/exports`, and brute-force traffic hits a clean `429`. The grid is fully online.

## Explain

The service answers HTTP requests but the orders table has yet to be created. Why should the readiness check return `503`?

Model answer: The process is alive, but sending orders to it now would cause failures. Readiness tells the router when this instance can serve real traffic.

1. (correct) The router should hold back traffic until the table exists.
2. The process has stopped running.
   Why not: The process is running and can answer the readiness request.
3. The next readiness request will create the table.
   Why not: Startup runs the migration, while readiness reports the result.
