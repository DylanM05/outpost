---
id: call-a-real-server
kind: terminal
title: Call a real server
system: Exchange floor
symbol: controller
scene: files
skills: http, api-design
---

## Briefing

So far, requests have been dictionaries passed from one function to another. That's a good way to test an API, but nothing has crossed a network yet. In `~/exchange` there's a small exchange that listens for real HTTP requests. Start it, call it, and read exactly what comes back.

## Objective

1. In `~/exchange`, start `server.py`. It listens on port 8070 of this machine.
2. Send `GET http://127.0.0.1:8070/listings`. Save the whole response in `~/exchange/get.txt`: the status line, the headers and the body.
3. Send a `POST` to the same address with this JSON body. Save the whole response in `~/exchange/post.txt`.

   ```json
   {"sku": "WIRE-3", "quantity": 25}
   ```

   If the server refuses the request, read its answer and fix what it complains about. `post.txt` must hold the response that created the listing.
4. Send exactly the same `POST` once more, without saving it over `post.txt`. Report the status code you get this time.

## Concept

A server is a program that keeps running and waits. It listens on a **port**, a number that says which program on the machine a request is for. `127.0.0.1`, also called `localhost`, always means "this machine".

`python3 server.py` would hold your terminal until you stop it. An `&` at the end runs it in the background and gives you the prompt back. Send its log to a file so it doesn't print over your work:

```bash
python3 server.py > server.log 2>&1 &
```

Give it a few seconds to start. `kill %1` stops it later. If you leave this mission and come back, your files are still here but the server isn't running, so start it again.

`curl` sends HTTP requests from the terminal:

| Option | Does |
|---|---|
| `-i` | prints the status line and headers before the body |
| `-s` | hides the progress meter |
| `-H 'Name: value'` | adds a request header |
| `-d 'text'` | sends the text as the body, and makes the request a `POST` |

`curl -i` prints a response in the order it arrives: the status line, one header per line, an empty line, then the body. Add `> get.txt` to save it.

If `curl` says it couldn't connect, nothing is listening on that port. The server hasn't finished starting, or it has stopped. Look in `server.log`. A `404` or `409` is different: the server is there, and it's answering you.

Python can do the same with `urllib.request`. It works, but it takes more typing for a quick look.

## Hints

1. Work inside `~/exchange`. Start the server first, wait a moment, and try `curl -i http://127.0.0.1:8070/listings` without saving anything.
2. `-d` tells the server your body is a web form unless you say otherwise. Which header describes the type of the body?
3. Use `curl -s -i -H 'Content-Type: application/json' -d '{"sku": "WIRE-3", "quantity": 25}' http://127.0.0.1:8070/listings > post.txt`. Run it again without `> post.txt` and read the number on the first line. If `WIRE-3` already exists before you've saved the first answer, stop the server with `kill %1` and start it again.

## Root setup

```bash
ip link set lo up
```

## Setup

```bash
mkdir exchange
cat > exchange/server.py <<'EOF'
"""server.py: a small exchange that answers real HTTP requests."""

import json
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 8070
listings = {"FUEL-1": 40, "ROPE-2": 12}


class Exchange(BaseHTTPRequestHandler):
    def reply(self, status, data, location=None):
        body = (json.dumps(data) + "\n").encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        if location:
            self.send_header("Location", location)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/listings":
            return self.reply(404, {"error": "not found"})
        rows = [{"sku": sku, "quantity": listings[sku]} for sku in sorted(listings)]
        self.reply(200, rows)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length)
        if self.path != "/listings":
            return self.reply(404, {"error": "not found"})
        if "application/json" not in self.headers.get("Content-Type", ""):
            return self.reply(415, {"error": "content-type must be application/json"})
        try:
            data = json.loads(body)
            sku, quantity = str(data["sku"]), int(data["quantity"])
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "send a sku and a quantity as JSON"})
        if sku in listings:
            return self.reply(409, {"error": sku + " is already listed"})
        listings[sku] = quantity
        self.reply(201, {"sku": sku, "quantity": quantity}, location="/listings/" + sku)


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", PORT), Exchange)
    print(f"Listening on http://127.0.0.1:{PORT}", flush=True)
    server.serve_forever()
EOF
```

## Report

What status code does the server send when you repeat the same `POST`?

```text
409
```

## Checks

```python
import json

def response(path):
    # A saved response: its status code, headers with lowercase names, and JSON body.
    text = (read(path) or "").replace("\r", "").lstrip()
    head, _, body = text.partition("\n\n")
    first, *rest = head.split("\n")
    code = re.search(r"\b([1-5]\d\d)\b", first)
    headers = {name.strip().lower(): value.strip() for name, colon, value in (line.partition(":") for line in rest) if colon}
    try:
        data = json.loads(body)
    except ValueError:
        data = None
    return int(code.group(1)) if code else None, headers, data

got = response("~/exchange/get.txt")
made = response("~/exchange/post.txt")
expect("get.txt starts with a 200 status", got[0], 200, "Save the response with curl -s -i, so the status line comes first.")
check("get.txt has the headers", got[1].get("content-type") == "application/json", "Use -i so curl prints the headers too.")
check("get.txt has the listings", isinstance(got[2], list) and {"sku": "FUEL-1", "quantity": 40} in got[2],
      "The body comes after an empty line. Save the whole response from GET /listings.")
expect("post.txt shows the listing was created", made[0], 201, "Read the error in post.txt. It says what the server didn't accept.")
expect("post.txt has the new listing", made[2], {"sku": "WIRE-3", "quantity": 25}, "Send the JSON body from the Objective.")
expect("The status of the repeated POST", lambda: re.findall(r"\b[1-5]\d\d\b", answer()), ["409"], "Send the same POST again with -i and read the first line.", reveal=False)
```

## Hidden checks

```python
check("post.txt has the headers", made[1].get("location") == "/listings/WIRE-3", "Save the headers of the POST response as well.")
```

## Solution

```bash
cd exchange
python3 server.py > server.log 2>&1 &
# Retrying covers the moment the server needs to start.
curl -s -i --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:8070/listings > get.txt
curl -s -i -H 'Content-Type: application/json' -d '{"sku": "WIRE-3", "quantity": 25}' http://127.0.0.1:8070/listings > post.txt
curl -s -i -H 'Content-Type: application/json' -d '{"sku": "WIRE-3", "quantity": 25}' http://127.0.0.1:8070/listings
kill %1
```

## Restored

Real bytes went out, and real bytes came back. The status codes, headers and JSON are the ones you've been building by hand, and now you can check them on any server you meet.
