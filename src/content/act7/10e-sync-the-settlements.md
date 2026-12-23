---
id: sync-the-settlements
title: Sync the settlements
system: Settlement sync
symbol: controller
scene: tests
skills: http, reliability, sql
---

## Briefing

Valley Station sends stock one page at a time. The radio often drops out on page two. A failed download must leave the previous catalog intact.

## Objective

Complete `SettlementBridge.sync_from_valley(self)` in the supplied class. Start at page 1. Call `self.valley_transport("GET", url, headers=headers, body=None)` with `url` equal to `self.valley_url + "/catalog?page=N"`. Send `Authorization: Bearer <self.valley_token>` and `Accept: application/json`.

- Read `status` from the response dictionary. On `429` or `5xx`, allow three attempts **per page**. Raise `PermissionError` immediately for `401` and `RuntimeError` for other failures or exhausted retries.
- A `200` response has a JSON string in `body`. Collect its `items` in order and follow `next_page` until it is `null`.
- After all pages arrive, insert or replace each item's `sku`, `name`, `category` and `quantity` in `catalog`. Commit and return the number of items received. Keep unrelated rows.

## Concept

A retry repeats a request for one page. A database transaction groups the writes for the whole download. Fetching every page before writing keeps a late network failure from leaving half a snapshot in the connection.

Valley owns the stock figures in this exercise, so its quantity replaces the local one. If the bridge also sells stock, a production version must report those orders to Valley. Otherwise the next sync puts the sold units back.

## Hints

1. Put the three-attempt loop inside the page loop and advance only after a successful response.
2. Decode `resp["body"]` with `json.loads`. Use the returned page number, even if the server skips a number.
3. Inside `with self.conn:`, use `INSERT ... ON CONFLICT(sku) DO UPDATE SET quantity = excluded.quantity` and update name and category too.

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
```

## Starter: guided

```diff
-            for _ in range(3):
+            # How many attempts does a busy page get?
+            for _ in range(2):
```

## Starter: standard

```python
    def sync_from_valley(self):
        headers = {
            "Authorization": f"Bearer {self.valley_token}",
            "Accept": "application/json",
        }
        page = 1
        items = []
        # Fetch the full snapshot before writing to SQLite.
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
```

## Starter: challenge

```python
    def sync_from_valley(self):
        pass
```

## Checks

```python
import sqlite3 as _sq, json as _json

def _snapshot(statuses, token="valley-key"):
    calls = []
    conn = _sq.connect(":memory:")
    def transport(method, url, headers, body):
        calls.append((method, url, headers, body))
        status = statuses.pop(0)
        page = int(url.split("=")[-1])
        row = {"sku": str(page), "name": "Fuel", "category": "fuel", "quantity": page}
        return {"status": status, "body": _json.dumps({"items": [row], "next_page": 4 if page == 1 else None})}
    service = get("SettlementBridge")(conn, transport, "https://valley.local/", token, "api", "hook")
    return service, conn, calls

def _download(statuses):
    service, conn, calls = _snapshot(statuses)
    count = service.sync_from_valley()
    return count, conn.execute("SELECT sku, quantity FROM catalog ORDER BY sku").fetchall(), len(calls)

expect("follow the link from page 1 to page 4", lambda: _download([200, 200]), (2, [("1", 1), ("4", 4)], 2))
expect("each page gets a fresh retry budget", lambda: _download([429, 200, 503, 429, 200]), (2, [("1", 1), ("4", 4)], 5))
```

## Hidden checks

```python
def _failure(statuses):
    service, conn, calls = _snapshot(statuses)
    try:
        service.sync_from_valley()
    except (PermissionError, RuntimeError) as exc:
        return type(exc).__name__, len(calls), conn.execute("SELECT COUNT(*) FROM catalog").fetchone()[0]

expect("credentials fail immediately", lambda: _failure([401]), ("PermissionError", 1, 0))
expect("permanent failure", lambda: _failure([404]), ("RuntimeError", 1, 0))
expect("no partial snapshot on exhaustion", lambda: _failure([200, 500, 500, 500]), ("RuntimeError", 4, 0))

def _refresh():
    service, conn, calls = _snapshot([200, 200], "new-key")
    conn.execute("INSERT INTO catalog VALUES ('1','Old','old',9), ('7','Extra','gear',2)")
    service.sync_from_valley()
    return calls[0], conn.execute("SELECT * FROM catalog WHERE sku != '4' ORDER BY sku").fetchall(), conn.in_transaction

expect("authorized refresh preserves unrelated rows", _refresh, (("GET", "https://valley.local/catalog?page=1", {"Authorization": "Bearer new-key", "Accept": "application/json"}, None), [("1", "Fuel", "fuel", 1), ("7", "Extra", "gear", 2)], False))
```

## Solution

```python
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
```

## Restored

Valley's snapshot is in SQLite. Kestrel Ridge can now open the catalog to local orders.

## Explain

Page 1 arrives, then page 2 fails three times. Why does the catalog still hold the old rows instead of page 1's new stock?

Model answer: The method collects every page in `items` before it opens the transaction. The `RuntimeError` is raised while it is still fetching, so nothing has been written and the old catalog is untouched.

1. `with self.conn:` rolls back the page 1 writes when page 2 fails.
   Why not: Nothing is written while pages are being fetched. The `with` block only starts after every page has arrived.
2. Each retry downloads page 1 again and throws away what it had.
   Why not: A retry repeats only the page that failed. Page 1's items are already in the list.
3. SQLite blocks writes while an HTTP request is open.
   Why not: The database knows nothing about the network. The code simply hasn't reached its writes.
4. (correct) The error is raised while pages are still being collected in memory, before any write.
