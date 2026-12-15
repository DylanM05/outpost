---
id: sql-fuel-bill
kind: code
language: sql
title: Build the monthly fuel bill
system: Records audit
symbol: controller
scene: tests
skills: sql-data-cleaning, sql-dates, sql-history
assessment: true
---

## Briefing

Supply wants a fuel bill for the window in `report_window`. The radio log is messy. Operators type callsigns in any case and sometimes with spaces. They resend a reading when they correct it. Strangers on the band log readings too. The price per liter changed partway through the month.

## Objective

Write one `SELECT` that returns `day`, `liters` and `cost_cents`, with one row for every day from `start_day` to `end_day` inclusive, ordered by day.

- Match `fuel_log.callsign` to `stations.callsign` after trimming spaces and converting to upper case. Ignore readings from unknown callsigns.
- For each station and day, keep only the copy with the latest `received_at`. If two copies arrive at the same time, the one with the higher `id` wins.
- `liters` is the total of those readings for the day, or 0 when nobody reported.
- `cost_cents` is `liters` times the price in effect that day: the `prices` row with the latest `valid_from` on or before the day. A price applies from its `valid_from` until the next one starts.

Dates are `YYYY-MM-DD` text, and every day in the window has a price.

## Concept

Clean the records before you add them up. Build the calendar separately, then attach totals and prices to it. A day with no readings stays in the report.

## Hints

1. A recursive CTE can produce one row per day with `date(day, '+1 day')`.
2. `ROW_NUMBER()` partitioned by station and day marks the newest copy as 1.
3. A correlated subquery with `ORDER BY valid_from DESC LIMIT 1` finds the price for one day.

## Setup

```sql
CREATE TABLE stations (id INTEGER PRIMARY KEY, callsign TEXT NOT NULL UNIQUE);
CREATE TABLE fuel_log (
  id INTEGER PRIMARY KEY,
  callsign TEXT NOT NULL,
  day TEXT NOT NULL,
  liters INTEGER NOT NULL,
  received_at TEXT NOT NULL
);
CREATE TABLE prices (valid_from TEXT PRIMARY KEY, price_cents INTEGER NOT NULL);
CREATE TABLE report_window (start_day TEXT NOT NULL, end_day TEXT NOT NULL);

INSERT INTO stations VALUES (1, 'KITE'), (2, 'GULL');
INSERT INTO prices VALUES ('2026-03-01', 150), ('2026-03-03', 180);
INSERT INTO report_window VALUES ('2026-03-01', '2026-03-04');
INSERT INTO fuel_log VALUES
  (1, 'KITE', '2026-03-01', 40, '2026-03-01T20:00'),
  (2, 'GULL', '2026-03-01', 10, '2026-03-01T21:00'),
  (3, 'KITE', '2026-03-01', 45, '2026-03-02T08:00'),
  (4, 'gull ', '2026-03-03', 20, '2026-03-03T19:00'),
  (5, 'HERON', '2026-03-03', 99, '2026-03-03T19:30'),
  (6, 'kite', '2026-03-04', 5, '2026-03-04T18:00');
```

## Starter

```sql
-- One row per day in report_window: day, liters, cost_cents.
SELECT day, SUM(liters) AS liters, 0 AS cost_cents
FROM fuel_log
GROUP BY day
ORDER BY day;
```

## Checks

```python
expect("Return day, liters and cost_cents", lambda: columns, ["day", "liters", "cost_cents"])
expect("List every day in the window", lambda: [r[0] for r in rows],
       ["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-04"])
expect("Keep only the latest correction for each station and day",
       lambda: [r[1] for r in rows if r[0] == "2026-03-01"], [55])
expect("Match messy callsigns and skip unknown stations",
       lambda: [r[1] for r in rows if r[0] == "2026-03-03"], [20])
_price = {"2026-03-01": 150, "2026-03-02": 150, "2026-03-03": 180, "2026-03-04": 180}
expect("Price each day at the rate in effect (lists wrongly priced days)",
       lambda: [r[0] for r in rows if r[2] != r[1] * _price.get(r[0], 0)], [])
```

## Hidden checks

```python
def _later_window():
    conn.executescript("""
        UPDATE report_window SET start_day = '2026-03-03', end_day = '2026-03-06';
        INSERT INTO prices VALUES ('2026-03-05', 200);
        INSERT INTO fuel_log VALUES
          (7, 'GULL', '2026-03-05', 3, '2026-03-05T10:00'),
          (8, ' gull', '2026-03-05', 4, '2026-03-05T10:00'),
          (9, 'KITE ', '2026-03-06', 2, '2026-03-06T09:00');
    """)
    return run_user_sql()

def _single_quiet_day():
    conn.execute("UPDATE report_window SET start_day = '2026-03-02', end_day = '2026-03-02'")
    return run_user_sql()

expect("Break ties by id and follow a new price", _later_window, [
    ["2026-03-03", 20, 3600],
    ["2026-03-04", 5, 900],
    ["2026-03-05", 4, 800],
    ["2026-03-06", 2, 400],
])
expect("Report a one-day window with no readings", _single_quiet_day, [["2026-03-02", 0, 0]])
```

## Solution

```sql
WITH RECURSIVE days(day) AS (
  SELECT start_day FROM report_window
  UNION ALL
  SELECT date(days.day, '+1 day')
  FROM days, report_window
  WHERE days.day < report_window.end_day
),
copies AS (
  SELECT
    s.id AS station_id,
    f.day,
    f.liters,
    ROW_NUMBER() OVER (
      PARTITION BY s.id, f.day
      ORDER BY f.received_at DESC, f.id DESC
    ) AS copy_rank
  FROM fuel_log AS f
  JOIN stations AS s ON s.callsign = UPPER(TRIM(f.callsign))
),
totals AS (
  SELECT day, SUM(liters) AS liters
  FROM copies
  WHERE copy_rank = 1
  GROUP BY day
)
SELECT
  d.day,
  COALESCE(t.liters, 0) AS liters,
  COALESCE(t.liters, 0) * (
    SELECT p.price_cents
    FROM prices AS p
    WHERE p.valid_from <= d.day
    ORDER BY p.valid_from DESC
    LIMIT 1
  ) AS cost_cents
FROM days AS d
LEFT JOIN totals AS t ON t.day = d.day
ORDER BY d.day;
```

## Restored

The bill matches the depot's own meter: 70 liters and 12,750 cents for the four days.
