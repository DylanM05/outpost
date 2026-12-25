---
id: merge-headers
kind: code
title: Combine repeated headers safely
system: Header parser
symbol: equipment
scene: tests
skills: http-protocol
---

## Briefing

HTTP requests frequently send the same header name multiple times:

```text
Accept: text/html
Accept: application/json
```

RFC 9110 lets servers combine repeated headers with `", "` — **except** security-critical framing headers like `Content-Length`! If a request carries two *different* `Content-Length` values (`Content-Length: 10` and `Content-Length: 42`), you must reject it immediately with `ValueError`. A second `Host` line is never allowed at all.

## Objective

The supplied `_parse_line(line)` returns a lowercase name and a trimmed value. Decide how to combine them when a name appears twice.

Write `parse_headers(lines)` where `lines` is a list of raw header lines (`bytes` or `str`):

- Parse each line strictly (valid token name, no whitespace before `:`, lowercase name, trimmed value).
- If a header name repeats:
  - If `name == "content-length"`: raise `ValueError` if the new value differs from the existing value (if identical, keep it).
  - If `name == "host"`: raise `ValueError`, even when both values are the same.
  - For any other header: join with `", "` (`headers[name] = f"{headers[name]}, {value}"`).
- Return the resulting lowercase-key `dict[str, str]`.

## Concept

Why reject conflicting duplicate `Content-Length` headers instead of picking the first or last one?

Because if Proxy A picks the *first* `Content-Length` and Server B picks the *last* `Content-Length`, an attacker can smuggle a second hidden HTTP request inside the body of the first! Rejecting ambiguous framing with `400 Bad Request` (`ValueError` here) is mandatory in RFC 9112.

`Host` names the site the request is for. With two of them, a proxy could trust the first and the server behind it the second. RFC 9112 says a server must answer `400` to any request with more than one `Host` line, so matching values don't help.

## Hints

1. Call the supplied `_parse_line` helper for every line in `lines`.
2. When `name in headers`: if `name == "host"`, raise `ValueError`; if `name == "content-length"`, compare `value != headers[name]` -> `raise ValueError`, else leave as-is; otherwise combine `f"{headers[name]}, {value}"`.

## Provided

```python
TOKEN_CHARS = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&'*+-.^_`|~")


def _parse_line(line):
    text = line.decode("latin-1") if isinstance(line, bytes) else line
    if ":" not in text:
        raise ValueError("missing colon")
    name, value = text.split(":", 1)
    if not name or not all(ch in TOKEN_CHARS for ch in name):
        raise ValueError("invalid header name")
    return name.lower(), value.strip(" \t")
```

## Starter: guided

```diff
-                headers[name] = f"{headers[name]}, {value}"
+                # What separates two values of the same header?
+                headers[name] = f"{headers[name]} {value}"
```

## Starter: standard

```python
def parse_headers(lines):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
expect(
    "combines repeated non-framing headers with comma-space",
    lambda: get("parse_headers")([
        b"Host: ridge.local",
        b"Accept: text/plain",
        b"accept: application/json",
    ]),
    {"host": "ridge.local", "accept": "text/plain, application/json"},
)
def rejects_conflicting_cl():
    try:
        get("parse_headers")([b"Content-Length: 10", b"Content-Length: 20"])
        return False
    except ValueError:
        return True
check("conflicting duplicate Content-Length raises ValueError", rejects_conflicting_cl)

def rejects_two_hosts(second):
    try:
        get("parse_headers")([b"Host: ridge.local", b"Accept: text/plain", second])
        return False
    except ValueError:
        return True
check("a second Host line raises ValueError", lambda: rejects_two_hosts(b"host: valley.local"))
```

## Hidden checks

```python
expect(
    "identical duplicate Content-Length is tolerated",
    lambda: get("parse_headers")([b"Content-Length: 12", b"content-length: 12"]),
    {"content-length": "12"},
)
check("a second Host line is rejected even when the values match", lambda: rejects_two_hosts(b"Host: ridge.local"))
expect("empty list returns {}", lambda: get("parse_headers")([]), {})
```

## Solution

```python
def parse_headers(lines):
    headers = {}
    for line in lines:
        name, value = _parse_line(line)
        if name in headers:
            if name == "host":
                raise ValueError("more than one Host header")
            if name == "content-length":
                if headers[name] != value:
                    raise ValueError("conflicting Content-Length headers")
            else:
                headers[name] = f"{headers[name]}, {value}"
        else:
            headers[name] = value
    return headers
```

## Restored

Multi-value headers merge cleanly per RFC 9110 while a second `Host` line and conflicting `Content-Length` smuggling attempts fail fast.
