---
id: sql-quiet-days
kind: code
language: sql
title: Show the quiet days in the drop report
system: Calendar room
symbol: equipment
scene: tests
skills: sql-dates
---

## Briefing

The weekly drop report lists only the days when supplies arrived. On a week with two drops it shows two rows, and nobody can tell which days were missed.

## Objective

Return `day` and `crates` for every day from `2026-03-01` to `2026-03-07` inclusive, ordered by day. Days without a drop show 0 crates. A day with several drops shows their total.

## Concept

A recursive CTE can generate rows that no table stores. Start with the first day, then add one day per step until you reach the last day:

```sql
WITH RECURSIVE days(day) AS (
  SELECT '2026-03-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2026-03-07'
)
```

Then `LEFT JOIN` the drops onto the calendar. An inner join keeps only days that match a drop.

## Hints

1. Run the starter and count the rows.
2. Which join keeps calendar rows that have no match?
3. `COALESCE(SUM(...), 0)` turns an empty total into 0.

## Setup

```sql
CREATE TABLE drops (id INTEGER PRIMARY KEY, day TEXT NOT NULL, crates INTEGER NOT NULL);

INSERT INTO drops (day, crates) VALUES
  ('2026-03-02', 4),
  ('2026-03-05', 2),
  ('2026-03-05', 3),
  ('2026-02-28', 9);
```

## Starter: guided

```sql
WITH RECURSIVE days(day) AS (
  SELECT '2026-03-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2026-03-07'
)
SELECT d.day, COALESCE(SUM(x.crates), 0) AS crates
FROM days AS d
JOIN drops AS x ON x.day = d.day
GROUP BY d.day
ORDER BY d.day;
```

## Starter: standard

```sql
-- Build March 1-7 with a recursive CTE, then attach the drops.
SELECT day, SUM(crates) AS crates
FROM drops
GROUP BY day;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Return day and crates", lambda: columns, ["day", "crates"])
expect("Add up several drops on one day", lambda: [r for r in rows if r[0] == "2026-03-05"], [["2026-03-05", 5]])
expect("List all seven days, with 0 on quiet days", lambda: rows, [
    ["2026-03-01", 0], ["2026-03-02", 4], ["2026-03-03", 0], ["2026-03-04", 0],
    ["2026-03-05", 5], ["2026-03-06", 0], ["2026-03-07", 0],
])
```

## Hidden checks

```python
def _late_drop():
    conn.execute("INSERT INTO drops (day, crates) VALUES ('2026-03-07', 1), ('2026-03-08', 6)")
    return run_user_sql()[-2:]

expect("Stop on March 7 and include its drops", _late_drop, [["2026-03-06", 0], ["2026-03-07", 1]])
```

## Solution

```sql
WITH RECURSIVE days(day) AS (
  SELECT '2026-03-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2026-03-07'
)
SELECT d.day, COALESCE(SUM(x.crates), 0) AS crates
FROM days AS d
LEFT JOIN drops AS x ON x.day = d.day
GROUP BY d.day
ORDER BY d.day;
```

## Restored

The report shows five quiet days. The planner moves one drop into the gap.
