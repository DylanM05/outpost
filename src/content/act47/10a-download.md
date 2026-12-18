---
id: coast-download
kind: terminal
language: go
title: Fetch a live forecast
system: Shell diagnostics
symbol: instrument
scene: console
skills: http-cli, shell
---

## Briefing

The operator suspects the Go client is reading yesterday’s data. Check the server directly from the relay terminal. This service runs entirely inside the training machine.

## Objective

Use `curl` to GET `http://127.0.0.1:8047/waves.json`. Save the unmodified JSON response body in `waves.json` in your home folder. Save the response headers in a separate file named `headers.txt`. Verify the status before submitting.

## Concept

The loopback address 127.0.0.1 reaches a service on the same machine. Here the port is 8047. curl sends a GET by default. Use `-D filename` to save response headers and `-o filename` for the body. The combined flags `-fsS` cause HTTP errors to fail the command, hide the progress meter and show errors. You can inspect the first line of a file with `head -n 1`.

## Hints

1. Use -D for headers.txt and -o for waves.json in the same curl command.
2. Check that headers.txt begins with a successful HTTP status and that waves.json contains only JSON.

## Root setup

```bash
ip link set lo up
mkdir -p /tmp/coast
cat > /tmp/coast/waves.json <<'JSON'
{"day":"Friday","stations":[{"id":"Reef","cm":80},{"id":"Cape","cm":122},{"id":"Pier","cm":65},{"id":"Bar","cm":90}]}
JSON
cd /tmp/coast
su -s /bin/sh ranger -c 'exec python3 -m http.server 8047 --bind 127.0.0.1' </dev/null >/tmp/coast.log 2>&1 &
for attempt in $(seq 1 60); do
    if curl -fs http://127.0.0.1:8047/waves.json >/dev/null; then exit 0; fi
    sleep 0.1
done
cat /tmp/coast.log >&2
exit 1
```

## Checks

```python
check("Used curl", ran("curl"), "Send the request from the terminal.")
check("Successful status", lambda: (read("headers.txt") or "").startswith(("HTTP/1.0 200 ", "HTTP/1.1 200 ")), "Save the response headers with -D.")
check("Original body", lambda: read("waves.json") == read("/tmp/coast/waves.json"), "Save the body with -o.")
```

## Hidden checks

```python
check("JSON response header", lambda: "content-type: application/json" in (read("headers.txt") or "").lower())
check("Body unchanged", lambda: run("cmp -s waves.json /tmp/coast/waves.json").code == 0)
```

## Solution

```bash
curl -fsS -D headers.txt -o waves.json http://127.0.0.1:8047/waves.json
head -n 1 headers.txt
```

## Restored

Dispatch can compare the raw response with the fields decoded in Go.
