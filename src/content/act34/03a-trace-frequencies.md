---
id: sql-trace-frequencies
kind: predict
language: sql
title: Find the frequency in effect
system: Rate archive
symbol: controller
scene: console
skills: sql-history, reading-code
---

## Briefing

Each station's radio frequency is stored with the dates it applied. A query for "today's frequencies" came back empty, and the operator assumed all stations were offline.

## Objective

Check each query’s date against the interval endpoints, including rows with no end date. Predict both query results exactly, including headers.

## Concept

A history table stores each version with `valid_from` and `valid_to`. The current version has no end yet, so its `valid_to` is `NULL`. `BETWEEN` compares against that `NULL`, the result is unknown, and the row is dropped.

Treat each range as half-open: it includes `valid_from` but not `valid_to`. On the day a station switches, only the new version matches. `COALESCE(valid_to, '9999-12-31')` gives the current version an end far in the future.

## Hints

1. Which rows in the first query have a `NULL` `valid_to`?
2. On March 1, KITE's first row ends and its second row starts. Only one can match.
3. A query with no matching rows still prints its header.

## Setup

```sql
CREATE TABLE freqs (
  station TEXT NOT NULL,
  freq REAL NOT NULL,
  valid_from TEXT NOT NULL,
  valid_to TEXT
);

INSERT INTO freqs VALUES
  ('KITE', 121.5, '2026-01-01', '2026-03-01'),
  ('KITE', 124.0, '2026-03-01', NULL),
  ('GULL', 118.2, '2026-02-01', NULL);
```

## Program

```sql
SELECT station, freq
FROM freqs
WHERE '2026-03-10' BETWEEN valid_from AND valid_to
ORDER BY station;

SELECT station, freq
FROM freqs
WHERE valid_from <= '2026-03-01'
  AND '2026-03-01' < COALESCE(valid_to, '9999-12-31')
ORDER BY station;
```

## Output

```text
station | freq
station | freq
GULL | 118.2
KITE | 124.0
```

## Restored

The board shows both stations on the air, with Kite on its new frequency.
