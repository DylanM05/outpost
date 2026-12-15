---
id: sql-newest-reading
kind: code
language: sql
title: Keep the newest reading per beacon
system: Intake desk
symbol: instrument
scene: tests
skills: sql-data-cleaning
---

## Briefing

When a beacon's battery reading looks wrong, the operator resends it. The status board shows every copy, so a beacon that was fixed yesterday still appears as low.

## Objective

Return `beacon_id` and `volts` from the most recent reading for each beacon, ordered by `beacon_id`. Use `received_at` to choose the newest copy. If two copies share a timestamp, keep the one with the higher `id`.

## Concept

`ROW_NUMBER() OVER (PARTITION BY beacon_id ORDER BY received_at DESC)` restarts at 1 for each beacon and gives 1 to the newest row. Filter on that number in an outer query. You can't use a window function inside `WHERE`, so compute it in a CTE first.

## Hints

1. Run the starter and compare beacon 2's voltage with its newest row.
2. The sort direction decides which copy gets number 1.
3. Add `id DESC` after `received_at DESC` to break ties.

## Setup

```sql
CREATE TABLE readings (
  id INTEGER PRIMARY KEY,
  beacon_id INTEGER NOT NULL,
  volts REAL NOT NULL,
  received_at TEXT NOT NULL
);

INSERT INTO readings VALUES
  (1, 1, 12.4, '2026-03-01T06:00'),
  (2, 2, 9.1,  '2026-03-01T06:05'),
  (3, 2, 12.1, '2026-03-01T09:40'),
  (4, 3, 11.8, '2026-03-01T07:00');
```

## Starter: guided

```sql
WITH ranked AS (
  SELECT
    beacon_id,
    volts,
    ROW_NUMBER() OVER (
      PARTITION BY beacon_id
      ORDER BY received_at ASC, id ASC
    ) AS copy_rank
  FROM readings
)
SELECT beacon_id, volts
FROM ranked
WHERE copy_rank = 1
ORDER BY beacon_id;
```

## Starter: standard

```sql
-- Number each beacon's readings, newest first, then keep number 1.
SELECT beacon_id, volts
FROM readings
ORDER BY beacon_id;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Return beacon_id and volts", lambda: columns, ["beacon_id", "volts"])
expect("Show one row per beacon", lambda: [r[0] for r in rows], [1, 2, 3])
expect("Use the newest copy of each reading", lambda: rows, [[1, 12.4], [2, 12.1], [3, 11.8]])
```

## Hidden checks

```python
def _tie():
    conn.execute("INSERT INTO readings VALUES (5, 3, 11.2, '2026-03-01T07:00'), (6, 4, 10.0, '2026-03-01T05:00')")
    return run_user_sql()

expect("Break a timestamp tie with the higher id", _tie, [[1, 12.4], [2, 12.1], [3, 11.2], [4, 10.0]])
```

## Solution

```sql
WITH ranked AS (
  SELECT
    beacon_id,
    volts,
    ROW_NUMBER() OVER (
      PARTITION BY beacon_id
      ORDER BY received_at DESC, id DESC
    ) AS copy_rank
  FROM readings
)
SELECT beacon_id, volts
FROM ranked
WHERE copy_rank = 1
ORDER BY beacon_id;
```

## Restored

Beacon 2 shows 12.1 volts. The board no longer lists it as low.
