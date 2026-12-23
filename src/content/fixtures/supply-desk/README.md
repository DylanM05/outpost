# Supply desk

A small web service that answers one question for the outposts:
what is on the shelves, and how much of it?

It uses only Python's standard library.

## Usage

Run these from this folder.

    pytest
    python3 -m supplydesk --port 8080

The first start reads `data/items.csv` into a SQLite file, `supply.db`.
Delete `supply.db` to go back to the stock list in `data/items.csv`.
Restart the service after you change the code.

## Endpoints

| Request | Answer |
| --- | --- |
| `GET /health` | `{"status": "ok"}` |
| `GET /items` | the first page of items |
| `GET /items?page=2&per_page=5` | another page, up to 50 items long |
| `GET /items/ROPE-10` | one item, or `404` |
| `POST /items` | adds an item from a JSON body with `sku`, `name`, `category` and `quantity` |

A list comes back in pages.

    {"items": [...], "page": 1, "per_page": 10, "total": 25, "next": 2}

To read the whole list, ask for page 1 and follow `next` until it is `null`.
Errors look like `{"error": "what went wrong"}`.

## Where things live

- `supplydesk/__main__.py` reads the options and starts the service.
- `supplydesk/server.py` turns requests into answers.
- `supplydesk/store.py` runs the SQL.
- `supplydesk/paging.py` works out pages.
- `data/items.csv` is the stock list.
