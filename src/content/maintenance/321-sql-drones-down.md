---
id: maintenance-sql-drones-down
language: sql
title: Count the drones that are down now
system: Intake desk
symbol: instrument
scene: tests
skills: sql-data-cleaning
reviewSkill: sql-data-cleaning
prerequisite: sql-clean-callsigns
---

## Briefing

Every status change is logged. The hangar counter still includes drones that went down yesterday and were repaired this morning.

## Objective

Return one column, `down`: the number of drones whose latest status is `'down'`. Use `changed_at` to find the latest row. When two rows share a time, the higher `id` is later.

## Concept

Find each drone's current row before you count.

## Hints

1. Drone 1 went down and came back.
2. Number each drone's rows from newest to oldest.

## Setup

```sql
CREATE TABLE status_log (id INTEGER PRIMARY KEY, drone INTEGER NOT NULL, status TEXT NOT NULL, changed_at TEXT NOT NULL);
INSERT INTO status_log VALUES
  (1, 1, 'down', '2026-03-01T08:00'),
  (2, 1, 'up', '2026-03-02T07:30'),
  (3, 2, 'down', '2026-03-01T09:00'),
  (4, 3, 'up', '2026-03-01T10:00');
```

## Starter

```sql
SELECT COUNT(DISTINCT drone) AS down
FROM status_log
WHERE status = 'down';
```

## Checks

```python
expect("Return down", lambda: columns, ["down"])
expect("Count only current statuses", lambda: rows, [[1]])
```

## Hidden checks

```python
def _tie():
    conn.execute("INSERT INTO status_log VALUES (5, 3, 'down', '2026-03-01T10:00'), (6, 2, 'up', '2026-03-03T06:00')")
    return run_user_sql()

expect("Break a time tie with the higher id", _tie, [[1]])
```

## Solution

```sql
WITH latest AS (
  SELECT
    status,
    ROW_NUMBER() OVER (PARTITION BY drone ORDER BY changed_at DESC, id DESC) AS rank_in_drone
  FROM status_log
)
SELECT COUNT(*) AS down
FROM latest
WHERE rank_in_drone = 1 AND status = 'down';
```

## Restored

The counter shows one drone down. Drone 1 is back in the air.
