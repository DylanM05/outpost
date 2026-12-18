---
id: maintenance-sql-radio-silence
language: sql
title: Measure the radio silence between contacts
system: Calendar room
symbol: equipment
scene: tests
skills: sql-dates
reviewSkill: sql-dates
prerequisite: sql-shift-hours
---

## Briefing

The silence report compares clock times only. A gap from 23:50 to 00:10 shows as minus 1,420 minutes.

## Objective

Return `heard_at` and `silent_minutes` for each contact after the first, ordered by `heard_at`. `silent_minutes` is the whole number of minutes since the previous contact.

## Concept

Subtract full timestamps, not their clock parts. A day has 1,440 minutes.

## Hints

1. `LAG(heard_at)` gives the previous contact's time.
2. Round the result and cast it to an integer.

## Setup

```sql
CREATE TABLE contacts (heard_at TEXT PRIMARY KEY);
INSERT INTO contacts VALUES ('2026-03-01 22:15'), ('2026-03-01 23:50'), ('2026-03-02 00:10');
```

## Starter

```sql
WITH paired AS (
  SELECT heard_at, LAG(heard_at) OVER (ORDER BY heard_at) AS previous
  FROM contacts
)
SELECT
  heard_at,
  (strftime('%H', heard_at) * 60 + strftime('%M', heard_at))
    - (strftime('%H', previous) * 60 + strftime('%M', previous)) AS silent_minutes
FROM paired
WHERE previous IS NOT NULL
ORDER BY heard_at;
```

## Checks

```python
expect("Return heard_at and silent_minutes", lambda: columns, ["heard_at", "silent_minutes"])
expect("Measure silences across midnight", lambda: [r[1] for r in rows], [95, 20])
```

## Hidden checks

```python
def _long():
    conn.execute("INSERT INTO contacts VALUES ('2026-03-03 00:40')")
    return [r[1] for r in run_user_sql()]

expect("Measure a silence longer than a day", _long, [95, 20, 1470])
```

## Solution

```sql
WITH paired AS (
  SELECT heard_at, LAG(heard_at) OVER (ORDER BY heard_at) AS previous
  FROM contacts
)
SELECT
  heard_at,
  CAST(ROUND((julianday(heard_at) - julianday(previous)) * 1440) AS INTEGER) AS silent_minutes
FROM paired
WHERE previous IS NOT NULL
ORDER BY heard_at;
```

## Restored

The midnight gap reads 20 minutes.
