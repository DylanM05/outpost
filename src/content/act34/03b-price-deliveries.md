---
id: sql-price-deliveries
kind: code
language: sql
title: Price each delivery at its own date
system: Rate archive
symbol: controller
scene: tests
skills: sql-history
---

## Briefing

The haulage rate rises on fixed dates. The invoice query prices every delivery at today's rate, so January's deliveries are billed at March prices.

## Objective

Return `id`, `day` and `cost_cents` for each delivery, ordered by `id`. `cost_cents` is `crates` times the rate in effect on the delivery day: the `rates` row with the latest `valid_from` on or before that day. A new rate applies from its own `valid_from`.

## Concept

This is an "as of" lookup. For one delivery, filter the history to versions that had started by that day, then take the newest one:

```sql
SELECT cents FROM rates
WHERE valid_from <= :day
ORDER BY valid_from DESC
LIMIT 1
```

Put that query inside the `SELECT` list and it runs once per delivery, using that delivery's day.

## Hints

1. Run the starter and check the delivery made on the day the rate changed.
2. Does a rate that starts today count today?

## Setup

```sql
CREATE TABLE rates (valid_from TEXT PRIMARY KEY, cents INTEGER NOT NULL);
CREATE TABLE deliveries (id INTEGER PRIMARY KEY, day TEXT NOT NULL, crates INTEGER NOT NULL);

INSERT INTO rates VALUES ('2026-01-01', 300), ('2026-02-01', 350), ('2026-03-15', 400);
INSERT INTO deliveries (day, crates) VALUES
  ('2026-01-20', 2),
  ('2026-02-01', 1),
  ('2026-03-20', 3);
```

## Starter: guided

```sql
SELECT
  d.id,
  d.day,
  d.crates * (
    SELECT r.cents
    FROM rates AS r
    WHERE r.valid_from < d.day
    ORDER BY r.valid_from DESC
    LIMIT 1
  ) AS cost_cents
FROM deliveries AS d
ORDER BY d.id;
```

## Starter: standard

```sql
-- Look up the rate in effect on each delivery's day.
SELECT d.id, d.day, d.crates * (SELECT MAX(cents) FROM rates) AS cost_cents
FROM deliveries AS d
ORDER BY d.id;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Return id, day and cost_cents", lambda: columns, ["id", "day", "cost_cents"])
expect("Bill old deliveries at the old rate", lambda: [r[2] for r in rows if r[0] in (1, 3)], [600, 1200])
expect("Apply a new rate on its first day", lambda: [r[2] for r in rows if r[0] == 2], [350])
```

## Hidden checks

```python
def _backdated():
    conn.execute("INSERT INTO rates VALUES ('2026-01-20', 320)")
    conn.execute("INSERT INTO deliveries (day, crates) VALUES ('2026-01-19', 1)")
    return run_user_sql()

expect("Follow a rate inserted out of order", _backdated, [
    [1, "2026-01-20", 640],
    [2, "2026-02-01", 350],
    [3, "2026-03-20", 1200],
    [4, "2026-01-19", 300],
])
```

## Solution

```sql
SELECT
  d.id,
  d.day,
  d.crates * (
    SELECT r.cents
    FROM rates AS r
    WHERE r.valid_from <= d.day
    ORDER BY r.valid_from DESC
    LIMIT 1
  ) AS cost_cents
FROM deliveries AS d
ORDER BY d.id;
```

## Restored

January's invoice drops by 200 cents. The February 1 delivery is billed at the new rate.
