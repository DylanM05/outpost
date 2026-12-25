---
id: retry-the-wire
title: Retry the wire
system: Client desk
symbol: instrument
scene: tests
skills: http, errors
---

## Briefing

Mountain radio links drop packets and return `503 Service Unavailable` or `429 Too Many Requests` when Valley Station is busy. Retrying a `503` makes sense; retrying a `400 Bad Request` or `404 Not Found` just wastes airtime on a request that will never succeed. Trying again at once doesn't help either: the station is busy, and now it has your request twice. Build a JSON request helper that retries only the errors that may pass, and waits a little longer each time.

## Objective

Write `request_json(transport, method, url, payload=None, headers=None, max_attempts=3, sleep=time.sleep)`.

- Copy `headers` (or start with `{}`) without mutating the caller's dict.
- If `payload is not None`, serialize it with `json.dumps(payload)` as `body` and set `"Content-Type": "application/json"` on the outgoing headers. Otherwise pass `body=None`.
- Call `transport(method, url, headers=out_headers, body=body)` up to `max_attempts` times:
  - Retry **only** if `status` is `429` or `500 <= status < 600`.
  - Stop immediately on any `2xx` or any other `4xx` status!
- Between two attempts, call `sleep(seconds)`. Wait 1 second after the first failed attempt, 2 after the second, 4 after the third, and keep doubling. Don't wait after the last attempt.
- Return `(status, parsed_body)`. `parsed_body` is `None` if the response body is empty (`""`) or `status == 204`. Otherwise it's `json.loads(resp["body"])`. If the body isn't valid JSON, return it as the text it is.

```python
# First call returns 503, second returns 201 with '{"id": 7}':
request_json(transport, "POST", "https://valley.local/orders", payload={"sku": "FUEL", "qty": 2})
# (201, {"id": 7}), after one call to sleep(1)
```

The checks pass their own `sleep`, which writes down the waits and returns at once.

## Concept

A busy server needs a pause. Doubling the wait each time is called **exponential backoff**. Many clients also add a small random amount, so that a thousand of them don't all come back in the same second. If the response has a `Retry-After` header, a real client waits as long as it says.

Taking `sleep` as an argument is the same trick as taking `transport`. The program waits for real, and a test doesn't have to.

Waiting for an answer needs a limit too. That limit is a **timeout**, and it belongs to the call that opens the connection. Python's `urllib.request.urlopen(url, timeout=10)` and `requests.get(url, timeout=10)` both raise an exception if the server stays silent for 10 seconds. Without a timeout, one stuck server can hang your program. The `transport` here would set it for you.

A `502 Bad Gateway` often comes from a machine that stands in front of the real server. It may send a web page, `<h1>Bad Gateway</h1>`, to a client that expected JSON. `json.loads` raises `json.JSONDecodeError` on that, and the crash would hide the status you needed to see.

HTTP methods carry meaning about what you're doing:

- `GET`: read a resource (no body).
- `POST`: create a new resource (JSON body, typically returns `201 Created`).
- `PUT`: replace a resource (JSON body, `200 OK` or `204 No Content`).
- `DELETE`: remove a resource (often returns `204 No Content` with an empty body).

This simulator assumes retrying is safe. A real order might already have been placed when a response fails or a request times out. Retry a write only if repeating it is safe or the server deduplicates attempts using the same idempotency key.

## Hints

1. Work out what you send before the loop, since every attempt sends the same thing. How can you add a header without changing the caller's dict?
2. Start with `out_headers = dict(headers) if headers else {}`. Encode `body = json.dumps(payload)` and set `out_headers["Content-Type"] = "application/json"` when `payload is not None`.
3. Loop `for attempt in range(max_attempts):`, call `transport`, and `break` unless `status == 429 or 500 <= status < 600`. If another attempt is coming (`attempt < max_attempts - 1`), call `sleep(2 ** attempt)`.
4. After the loop, return `None` for the body if `status == 204` or `not resp["body"]`. Otherwise put `json.loads(resp["body"])` in a `try`, and return `resp["body"]` itself on `json.JSONDecodeError`.

## Starter: guided

```diff
-        out_headers["Content-Type"] = "application/json"
+        # Compare the header with the encoding of the body.
+        out_headers["Content-Type"] = "text/plain"
```

## Starter: standard

```python
import json
import time


def request_json(transport, method, url, payload=None, headers=None, max_attempts=3, sleep=time.sleep):
    return (0, None)
```

## Starter: challenge

```python
```

## Checks

```python
import json as _json

def _scripted(responses):
    calls = []
    it = iter(responses)
    def transport(method, url, headers=None, body=None):
        calls.append((method, url, dict(headers or {}), body))
        return next(it)
    return transport, calls

# An answer without a sleep argument fails its own check and can still run the rest.
import inspect as _inspect
_waits = []

def _takes_sleep():
    parameters = _inspect.signature(get("request_json")).parameters
    return "sleep" in parameters or any(p.kind == p.VAR_KEYWORD for p in parameters.values())

def _request(*args, **options):
    _waits.clear()
    if _takes_sleep():
        options["sleep"] = _waits.append
    return get("request_json")(*args, **options)

t1, c1 = _scripted([
    {"status": 503, "headers": {}, "body": '{"error":"busy"}'},
    {"status": 429, "headers": {}, "body": '{"error":"slow down"}'},
    {"status": 201, "headers": {}, "body": '{"id": 7}'},
])
caller_headers = {"Authorization": "Bearer abc"}
expect(
    "retries 503 and 429 and succeeds on 3rd attempt",
    lambda: _request(t1, "POST", "https://valley.local/orders", payload={"sku": "FUEL", "qty": 2}, headers=caller_headers),
    (201, {"id": 7}),
)
expect("made 3 attempts", lambda: len(c1), 3)
check("request_json takes a sleep argument", _takes_sleep, "This mission now asks for waits. Add sleep=time.sleep to the parameters.")
expect("waits 1 second, then 2, and not after the last attempt", lambda: list(_waits), [1, 2], "Call sleep between attempts and double the wait each time.")
expect("sent Content-Type: application/json and JSON body", lambda: (c1[0][2].get("Content-Type"), _json.loads(c1[0][3])), ("application/json", {"sku": "FUEL", "qty": 2}))
expect("did not mutate caller headers", lambda: caller_headers, {"Authorization": "Bearer abc"})

t2, c2 = _scripted([
    {"status": 404, "headers": {}, "body": '{"error":"missing"}'},
    {"status": 200, "headers": {}, "body": '{"should":"never reach"}'},
])
expect("does NOT retry 404", lambda: (_request(t2, "GET", "https://valley.local/x"), len(c2)), ((404, {"error": "missing"}), 1))
```

## Hidden checks

```python
t3, c3 = _scripted([{"status": 204, "headers": {}, "body": ""}])
_page = "<h1>Bad Gateway</h1>"
t6, _ = _scripted([{"status": 502, "headers": {}, "body": _page}] * 4)
expect("a 502 with a web page for a body", lambda: _request(t6, "GET", "https://valley.local/x", max_attempts=4), (502, _page), "The body isn't JSON. Return it as text.")
expect("doubles the wait, and stops waiting once it gives up", lambda: list(_waits), [1, 2, 4], "Wait only when another attempt is coming.")
t7, _ = _scripted([{"status": 200, "headers": {}, "body": "{}"}])
expect("no wait after a success", lambda: (_request(t7, "GET", "https://valley.local/x"), list(_waits)), ((200, {}), []))

expect("handles 204 No Content with empty body", lambda: _request(t3, "DELETE", "https://valley.local/orders/7"), (204, None))
expect("DELETE without payload sends body=None", lambda: c3[0][3], None)

t4, c4 = _scripted([
    {"status": 500, "headers": {}, "body": '{"error":"down"}'},
    {"status": 502, "headers": {}, "body": '{"error":"bad gw"}'},
])
expect("stops after max_attempts=2 and returns last error", lambda: (_request(t4, "GET", "https://valley.local/x", max_attempts=2), len(c4)), ((502, {"error": "bad gw"}), 2))

t5, c5 = _scripted([{"status": 400, "headers": {}, "body": '{"error":"bad"}'}])
expect("does NOT retry 400", lambda: (_request(t5, "POST", "https://valley.local/x", payload={}), len(c5)), ((400, {"error": "bad"}), 1))
```

## Solution

```python
import json
import time


def request_json(transport, method, url, payload=None, headers=None, max_attempts=3, sleep=time.sleep):
    out_headers = dict(headers) if headers else {}
    body = None
    if payload is not None:
        body = json.dumps(payload)
        out_headers["Content-Type"] = "application/json"

    resp = None
    for attempt in range(max_attempts):
        resp = transport(method, url, headers=out_headers, body=body)
        status = resp["status"]
        if status != 429 and not (500 <= status < 600):
            break
        if attempt < max_attempts - 1:
            sleep(2 ** attempt)

    status = resp["status"]
    if status == 204 or not resp["body"]:
        return (status, None)
    try:
        return (status, json.loads(resp["body"]))
    except json.JSONDecodeError:
        return (status, resp["body"])
```

## Restored

The client desk rides out short radio blips, gives a busy station room to recover, and reports real mistakes at once.
