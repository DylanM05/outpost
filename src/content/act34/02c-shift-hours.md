---
id: sql-shift-hours
kind: code
language: sql
title: Pay the night shift correctly
system: Calendar room
symbol: equipment
scene: tests
skills: sql-dates
---

## Briefing

The payroll query subtracts the clock-in hour from the clock-out hour. Day shifts look fine. A shift from 22:00 to 06:00 comes out as minus sixteen hours.

## Objective

Return `crew`, `shift_start` and `hours` for each row in `shifts`, ordered by `shift_start`. `hours` is the length of the shift in hours, rounded to one decimal place.

## Concept

`strftime('%H', t)` reads only the hour from a timestamp and ignores the date, so it can't see a shift cross midnight. `julianday(t)` counts days, including fractions, from a fixed starting point. The difference between two of them is a length in days. Multiply by 24 to get hours.

## Hints

1. Run the starter and find the negative value.
2. Replace both `strftime('%H', ...)` calls with `julianday(...)`.
3. Multiply the difference by 24, then round to one place.

## Setup

```sql
CREATE TABLE shifts (
  crew TEXT NOT NULL,
  shift_start TEXT NOT NULL,
  shift_end TEXT NOT NULL
);

INSERT INTO shifts VALUES
  ('Ines', '2026-03-01 08:00', '2026-03-01 16:30'),
  ('Tomas', '2026-03-01 22:00', '2026-03-02 06:00'),
  ('Ada', '2026-03-02 09:15', '2026-03-02 13:45');
```

## Starter: guided

```sql
SELECT
  crew,
  shift_start,
  ROUND(
    (CAST(strftime('%H', shift_end) AS REAL) + CAST(strftime('%M', shift_end) AS REAL) / 60)
    - (CAST(strftime('%H', shift_start) AS REAL) + CAST(strftime('%M', shift_start) AS REAL) / 60),
    1
  ) AS hours
FROM shifts
ORDER BY shift_start;
```

## Starter: standard

```sql
-- Measure each shift with julianday() and convert days to hours.
SELECT crew, shift_start, 0 AS hours
FROM shifts
ORDER BY shift_start;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Return crew, shift_start and hours", lambda: columns, ["crew", "shift_start", "hours"])
expect("Count minutes in a day shift", lambda: [r[2] for r in rows if r[0] == "Ada"], [4.5])
expect("Pay a shift that crosses midnight", lambda: [r[2] for r in rows if r[0] == "Tomas"], [8.0])
```

## Hidden checks

```python
def _long():
    conn.execute("INSERT INTO shifts VALUES ('Rui', '2026-03-03 20:00', '2026-03-05 08:20')")
    return run_user_sql()

expect("Measure a shift longer than a day", _long, [
    ["Ines", "2026-03-01 08:00", 8.5],
    ["Tomas", "2026-03-01 22:00", 8.0],
    ["Ada", "2026-03-02 09:15", 4.5],
    ["Rui", "2026-03-03 20:00", 36.3],
])

def _late_entry():
    conn.execute("INSERT INTO shifts VALUES ('Mara', '2026-02-28 07:00', '2026-02-28 09:00')")
    return run_user_sql()[0]

expect("Sort a shift that was entered late", _late_entry, ["Mara", "2026-02-28 07:00", 2.0])
```

## Solution

```sql
SELECT
  crew,
  shift_start,
  ROUND((julianday(shift_end) - julianday(shift_start)) * 24, 1) AS hours
FROM shifts
ORDER BY shift_start;
```

## Restored

Tomas is paid for eight hours instead of losing sixteen.
