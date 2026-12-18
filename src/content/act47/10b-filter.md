---
id: coast-filter
kind: terminal
language: go
title: Filter the live wave feed
system: Shell diagnostics
symbol: instrument
scene: console
skills: http-cli, shell
---

## Briefing

The harbor crew needs a plain list of stations with waves below 90 cm. Fetch the current report and extract only the eligible names.

## Objective

Use `curl` to retrieve `http://127.0.0.1:8047/waves.json` and `jq` to filter the response. The top-level object contains a stations array of objects with id and cm. Write `open.txt` in your home folder with the id of each station below 90 cm, in response order, one unquoted name per line with a final newline.

## Concept

A shell pipe carries the standard output of one command into the next. The jq expression `.stations[]` produces each station in turn. Inside jq a pipe feeds values into a new filter such as `select(.cm < 100)`. A final `.id` projects a single field. Use `jq -r` for unquoted strings. Single quotes keep the shell from interpreting the jq program.

## Hints

1. First inspect curl output with jq . to see the available fields.
2. Inside one quoted expression, select the stations with cm below 90 before extracting .id. Redirect output with >.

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
check("Requested a forecast", ran("curl"), "Use curl to retrieve the current feed.")
check("Filtered JSON", ran("jq"), "Use jq to select station IDs.")
expect("Open stations", lambda: read("open.txt"), "Reef\nPier\n", "Keep the server order. Exclude exactly 90 cm.")
```

## Hidden checks

```python
check("Plain text saved", lambda: is_file("open.txt"))
```

## Solution

```bash
curl -fsS http://127.0.0.1:8047/waves.json | jq -r '.stations[] | select(.cm < 90) | .id' > open.txt
```

## Restored

The crew has a short list of possible departure points.
