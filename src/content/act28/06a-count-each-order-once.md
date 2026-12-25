---
id: sql-count-each-order-once
kind: code
language: sql
title: Count each order once
system: Totals desk
symbol: instrument
scene: tests
skills: sql-joins, sql-aggregations
---

## Briefing

North Depot promised its crews 50 crates and has 60 on the way. The new report says it promised 100. Nobody typed a wrong number, and the query runs without an error. The rows are being counted more than once.

## Objective

For every depot, report how much was promised and how much has been delivered. `orders` and `deliveries` both belong to a depot, and a depot can have any number of each.

Return one row per depot, ordered by `depot_id`, with these columns:

1. `depot_id`
2. `name`
3. `ordered`, the sum of `orders.crates` for the depot (`0` if it has no orders)
4. `delivered`, the sum of `deliveries.crates` for the depot (`0` if it has no deliveries)

## Concept

A join pairs rows. North has two orders (20 and 30 crates) and two deliveries (45 and 15). Join both tables to the depot and every order meets every delivery:

| order | delivery |
|---|---|
| 20 | 45 |
| 20 | 15 |
| 30 | 45 |
| 30 | 15 |

That's four rows, and each order appears twice. `SUM` adds what it sees, so 50 becomes 100. This is called **join fan-out**. It happens whenever you join two tables that each have several rows for the same parent.

`GROUP BY` can't undo it, because the extra rows are already there. `SUM(DISTINCT crates)` looks like a repair, but it also drops a real order that happens to have the same size as another.

The repair is to add up each table on its own first, so there's one row per depot before you join. A query in brackets can stand where a table would:

```sql
SELECT c.name, h.total
FROM crews c
LEFT JOIN (
  SELECT crew_id, SUM(hours) AS total
  FROM shifts
  GROUP BY crew_id
) h ON h.crew_id = c.crew_id;
```

To spot fan-out in a query you've been given, leave out the `GROUP BY`, select the rows for one parent, and count them.

## Hints

1. Run the join for North Depot alone, without `SUM` or `GROUP BY`. How many rows come back, and how often do you see each order?
2. Each total should come from a query that reads only one of the two tables. How many rows per depot does that query return?
3. Join `depots d` to `(SELECT depot_id, SUM(crates) AS crates FROM orders GROUP BY depot_id) o` with a `LEFT JOIN`, and do the same for `deliveries`. Select `COALESCE(o.crates, 0) AS ordered`.

## Setup

```sql
CREATE TABLE depots (
  depot_id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  depot_id TEXT NOT NULL REFERENCES depots(depot_id),
  crates INTEGER NOT NULL
);

CREATE TABLE deliveries (
  delivery_id INTEGER PRIMARY KEY,
  depot_id TEXT NOT NULL REFERENCES depots(depot_id),
  crates INTEGER NOT NULL
);

INSERT INTO depots (depot_id, name) VALUES
  ('D-1', 'North Depot'),
  ('D-2', 'East Depot'),
  ('D-3', 'South Depot'),
  ('D-4', 'West Depot');

INSERT INTO orders (order_id, depot_id, crates) VALUES
  (1, 'D-1', 20),
  (2, 'D-1', 30),
  (3, 'D-2', 25),
  (4, 'D-3', 10),
  (5, 'D-3', 10);

INSERT INTO deliveries (delivery_id, depot_id, crates) VALUES
  (1, 'D-1', 45),
  (2, 'D-1', 15),
  (3, 'D-2', 5);
```

## Starter: guided

```sql
SELECT
  d.depot_id,
  d.name,
  COALESCE(SUM(o.crates), 0) AS ordered,
  COALESCE(SUM(v.crates), 0) AS delivered
FROM depots d
-- How many rows does North Depot have after both joins?
LEFT JOIN orders o
  ON o.depot_id = d.depot_id
LEFT JOIN deliveries v
  ON v.depot_id = d.depot_id
GROUP BY d.depot_id, d.name
ORDER BY d.depot_id;
```

## Starter: standard

```sql
SELECT depot_id, name FROM depots ORDER BY depot_id;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("The four columns", lambda: columns, ["depot_id", "name", "ordered", "delivered"])
expect(
    "Each order and delivery counts once",
    lambda: rows,
    [
        ["D-1", "North Depot", 50, 60],
        ["D-2", "East Depot", 25, 5],
        ["D-3", "South Depot", 20, 0],
        ["D-4", "West Depot", 0, 0],
    ],
    "North has two orders and two deliveries. South has two orders of the same size.",
)
```

## Hidden checks

```python
def _more_rows():
    conn.execute("INSERT INTO orders (order_id, depot_id, crates) VALUES (6, 'D-2', 25), (7, 'D-2', 1)")
    conn.execute("INSERT INTO deliveries (delivery_id, depot_id, crates) VALUES (4, 'D-2', 5), (5, 'D-2', 5), (6, 'D-4', 8)")
    return run_user_sql()

expect(
    "Totals stay right when more orders and deliveries arrive",
    _more_rows,
    [
        ["D-1", "North Depot", 50, 60],
        ["D-2", "East Depot", 51, 15],
        ["D-3", "South Depot", 20, 0],
        ["D-4", "West Depot", 0, 8],
    ],
    "Add up each table on its own before joining it to the depots.",
)

def _depot_added_late():
    conn.execute("INSERT INTO depots (depot_id, name) VALUES ('D-0', 'Hill Depot')")
    return [row[0] for row in run_user_sql()]

expect("Depots come out in order of depot_id", _depot_added_late, ["D-0", "D-1", "D-2", "D-3", "D-4"])
```

## Solution

```sql
SELECT
  d.depot_id,
  d.name,
  COALESCE(o.crates, 0) AS ordered,
  COALESCE(v.crates, 0) AS delivered
FROM depots d
LEFT JOIN (
  SELECT depot_id, SUM(crates) AS crates
  FROM orders
  GROUP BY depot_id
) o ON o.depot_id = d.depot_id
LEFT JOIN (
  SELECT depot_id, SUM(crates) AS crates
  FROM deliveries
  GROUP BY depot_id
) v ON v.depot_id = d.depot_id
ORDER BY d.depot_id;
```

## Restored

North's promise is back to 50 crates, and it's covered with ten to spare. The desk now checks the row count before it trusts a total.
