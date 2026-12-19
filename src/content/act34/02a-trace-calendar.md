---
id: sql-trace-calendar
kind: predict
language: sql
title: Trace the resupply calendar
system: Calendar room
symbol: equipment
scene: console
skills: sql-dates, reading-code
---

## Briefing

The resupply planner booked a drop for "one month after January 31". The crew waited at the pad all of February 28, and the drop arrived three days later.

## Objective

Work through the date modifiers from left to right. Check how the final comparison treats an unpadded date. Predict both query results exactly, including headers.

## Concept

SQLite stores dates as text such as `2026-01-31`. `date(value, modifier, ...)` applies modifiers from left to right. `'+1 month'` keeps the day number, so February 31 rolls forward into March. `'start of month'` moves to the 1st first, which makes month ends safe to compute.

`julianday()` turns a date into a day count, so subtracting two of them gives the number of days between them.

Dates compare correctly as text only when every part has two digits. `'2026-3-9'` is not a valid SQLite date, and text comparison reads it one character at a time.

## Hints

1. 2026 is not a leap year.
2. Count from February 27 to March 2 one day at a time.
3. In the last query, compare the sixth character of each string.

## Program

```sql
SELECT
  date('2026-01-31', '+1 month') AS naive,
  date('2026-01-31', 'start of month', '+2 months', '-1 day') AS month_end,
  CAST(julianday('2026-03-02') - julianday('2026-02-27') AS INTEGER) AS gap;

SELECT '2026-03-10' < '2026-3-9' AS text_order;
```

## Output

```text
naive | month_end | gap
2026-03-03 | 2026-02-28 | 3
text_order
1
```

## Restored

The planner now books drops from the start of the month and stores every date with two-digit parts.
