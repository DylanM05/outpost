"""The stock list, kept in SQLite."""

import csv
import sqlite3
from typing import List, Optional

SCHEMA = """
CREATE TABLE IF NOT EXISTS items (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity >= 0)
)
"""


def connect(path: str) -> sqlite3.Connection:
    """Open the database and make sure the table is there."""
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute(SCHEMA)
    return conn


def load_csv(conn: sqlite3.Connection, path: str) -> int:
    """Add every row of a stock file. Returns how many there were."""
    with open(path, newline="") as file:
        rows = [(r["sku"], r["name"], r["category"], int(r["quantity"])) for r in csv.DictReader(file)]
    with conn:
        conn.executemany("INSERT INTO items VALUES (?, ?, ?, ?)", rows)
    return len(rows)


def add_item(conn: sqlite3.Connection, sku: str, name: str, category: str, quantity: int) -> dict:
    """Add one item. Raises sqlite3.IntegrityError if the SKU is taken."""
    with conn:
        conn.execute("INSERT INTO items VALUES (?, ?, ?, ?)", (sku, name, category, quantity))
    return {"sku": sku, "name": name, "category": category, "quantity": quantity}


def get_item(conn: sqlite3.Connection, sku: str) -> Optional[dict]:
    row = conn.execute("SELECT * FROM items WHERE sku = ?", (sku,)).fetchone()
    return dict(row) if row else None


def count_items(conn: sqlite3.Connection) -> int:
    return conn.execute("SELECT COUNT(*) FROM items").fetchone()[0]


def list_items(conn: sqlite3.Connection, limit: int, offset: int) -> List[dict]:
    """Items in name order. The SKU settles ties, so the order never changes."""
    rows = conn.execute(
        "SELECT * FROM items ORDER BY name, sku LIMIT ? OFFSET ?",
        (limit, offset),
    )
    return [dict(row) for row in rows]
