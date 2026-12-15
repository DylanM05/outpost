---
id: maintenance-sql-month-ends
language: sql
title: Close the books on the last day of each month
system: Calendar room
symbol: equipment
scene: tests
skills: sql-dates
reviewSkill: sql-dates
prerequisite: sql-shift-hours
---

## Briefing

The ledger closes each month 30 days after it opens. February closed in March, and January closed a day early.

## Objective

Return `month` and `closes` for each row of `months`, ordered by `month`. `closes` is the last day of that month as `YYYY-MM-DD`.

## Concept

Months have different lengths. Move to the start of the next month, then step back a day.

## Hints

1. Each `month` value is already the first day of the month.
2. Modifiers apply from left to right.

## Setup

```sql
CREATE TABLE months (month TEXT PRIMARY KEY);
INSERT INTO months VALUES ('2026-01-01'), ('2026-02-01'), ('2026-04-01');
```

## Starter

```sql
SELECT month, date(month, '+30 days') AS closes
FROM months
ORDER BY month;
```

## Checks

```python
expect("Return month and closes", lambda: columns, ["month", "closes"])
expect("Close on each month's last day", lambda: [r[1] for r in rows], ["2026-01-31", "2026-02-28", "2026-04-30"])
```

## Hidden checks

```python
def _leap():
    conn.execute("INSERT INTO months VALUES ('2028-02-01'), ('2026-12-01')")
    return [r[1] for r in run_user_sql()]

expect("Handle leap years and December", _leap, ["2026-01-31", "2026-02-28", "2026-04-30", "2026-12-31", "2028-02-29"])
```

## Solution

```sql
SELECT month, date(month, '+1 month', '-1 day') AS closes
FROM months
ORDER BY month;
```

## Restored

Every month now closes on its last day.
