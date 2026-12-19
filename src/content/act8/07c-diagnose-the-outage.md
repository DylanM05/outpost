---
id: diagnose-the-outage
title: Triage the outage
system: Incident triage
symbol: instrument
scene: tests
skills: observability, debugging, security
---

## Briefing

The incident room has four noisy log lines and one question. Turn telemetry into a short, dependable diagnosis before anyone edits the service.

## Objective

Write `diagnose_incident(log_lines)`. Each JSON string has a `request_id`, `path` and integer `status`. Return a dictionary with these fields.

- `error_count` counts statuses from 500 through 599.
- `top_failing_path` is the path with the most such errors. Break ties alphabetically.
- `first_error_request_id` identifies the first such error in input order. Both this and the path are `None` when there are no errors.
- `leaked_secret_count` counts lines containing an `api_secret` or `authorization` key with a value other than `"[REDACTED]"`. Ignore key case and check both the top level and the optional `headers` object. Count each affected line once, even on successful requests.

## Concept

Triage keeps two independent tallies. Error counts describe service health. Redaction counts describe a security failure. Keep the first request ID as you scan so the result points an operator to the earliest useful trace.

## Hints

1. Parse each line with `json.loads` and count statuses from 500 through 599.
2. Use `min(counts, key=lambda path: (-counts[path], path))` for the tie-break.
3. Check both the entry and its nested `headers` mapping.

## Starter: guided

```diff
-            fields.extend(headers.items())
+            # Which fields belong to the nested headers?
+            fields.extend(entry.items())
```

## Starter: standard

```python
def diagnose_incident(log_lines):
    import json
    errors_by_path = {}
    error_count = 0
    first_error_request_id = None
    leaked_secret_count = 0
    for line in log_lines:
        entry = json.loads(line)
        # Count failures and check both sources for leaked fields.
    top_failing_path = min(errors_by_path, key=lambda path: (-errors_by_path[path], path)) if errors_by_path else None
    return {"error_count": error_count, "top_failing_path": top_failing_path, "first_error_request_id": first_error_request_id, "leaked_secret_count": leaked_secret_count}
```

## Starter: challenge

```python

```

## Checks

```python
import json
logs = [
    json.dumps({"request_id": "r-1", "path": "/healthz", "status": 200}),
    json.dumps({"request_id": "r-2", "path": "/orders", "status": 500, "api_secret": "raw"}),
    json.dumps({"request_id": "r-3", "path": "/orders", "status": 503, "headers": {"Authorization": "Bearer raw"}}),
    json.dumps({"request_id": "r-4", "path": "/login", "status": 503, "headers": {"Authorization": "[REDACTED]"}}),
]
expect("triages errors and leaks", lambda: get("diagnose_incident")(logs), {"error_count": 3, "top_failing_path": "/orders", "first_error_request_id": "r-2", "leaked_secret_count": 2})
expect("no errors or leaks", lambda: get("diagnose_incident")([]), {"error_count": 0, "top_failing_path": None, "first_error_request_id": None, "leaked_secret_count": 0})
```

## Hidden checks

```python
import json
expect("ties break alphabetically", lambda: get("diagnose_incident")([json.dumps({"request_id": "a", "path": "/z", "status": 500}), json.dumps({"request_id": "b", "path": "/a", "status": 500})])["top_failing_path"], "/a")
safe = json.dumps({"request_id": "r-8", "path": "/health", "status": 200, "headers": {"AUTHORIZATION": "[REDACTED]"}})
leak = json.dumps({"request_id": "r-9", "path": "/login", "status": 401, "Api_Secret": "raw", "headers": {"Authorization": "raw"}})
expect("count leaked lines once even outside 5xx", lambda: get("diagnose_incident")([safe, leak]), {"error_count": 0, "top_failing_path": None, "first_error_request_id": None, "leaked_secret_count": 1})
```

## Solution

```python
def diagnose_incident(log_lines):
    import json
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

## Restored

Request `r-2` is the first failure. The orders endpoint accounts for two errors, and two lines exposed secrets. Take those findings to the incident room.
