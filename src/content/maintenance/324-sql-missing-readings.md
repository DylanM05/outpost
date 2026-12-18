---
id: maintenance-sql-missing-readings
language: sql
title: List the days the weather mast missed
system: Calendar room
symbol: equipment
scene: tests
skills: sql-dates
reviewSkill: sql-dates
prerequisite: sql-shift-hours
---

## Briefing

The mast sends one reading a day, but storms knock it offline. The gap report lists a day after the last reading as missing too.

## Objective

Return `day` for every date with no reading between the first and last reading days, inclusive, ordered by day.

## Concept

Bound the generated calendar by the data, then keep the days with no match.

## Hints

1. Check where the recursion stops.
2. A `LEFT JOIN` followed by `WHERE r.day IS NULL` keeps unmatched days.

## Setup

```sql
CREATE TABLE readings (day TEXT PRIMARY KEY, celsius REAL NOT NULL);
INSERT INTO readings VALUES ('2026-03-01', 2.5), ('2026-03-02', 1.0), ('2026-03-05', -3.0), ('2026-03-06', 0.5);
```

## Starter

```sql
WITH RECURSIVE days(day) AS (
  SELECT MIN(day) FROM readings
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day <= (SELECT MAX(day) FROM readings)
)
SELECT d.day
FROM days AS d
LEFT JOIN readings AS r ON r.day = d.day
WHERE r.day IS NULL
ORDER BY d.day;
```

## Checks

```python
expect("Return day", lambda: columns, ["day"])
expect("List only gaps inside the log", lambda: rows, [["2026-03-03"], ["2026-03-04"]])
```

## Hidden checks

```python
def _later():
    conn.execute("INSERT INTO readings VALUES ('2026-03-09', 4.0)")
    return run_user_sql()

expect("Follow a later last reading", _later, [["2026-03-03"], ["2026-03-04"], ["2026-03-07"], ["2026-03-08"]])
```

## Solution

```sql
WITH RECURSIVE days(day) AS (
  SELECT MIN(day) FROM readings
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < (SELECT MAX(day) FROM readings)
)
SELECT d.day
FROM days AS d
LEFT JOIN readings AS r ON r.day = d.day
WHERE r.day IS NULL
ORDER BY d.day;
```

## Restored

The report lists the two storm days and nothing else.
