---
id: sql-filter-clause-trace
kind: predict
language: sql
title: Trace SQL aggregate FILTER (WHERE ...) pivot expressions
system: Pivot gallery
symbol: instrument
scene: console
skills: sql-fulltext-analytics, reading-code
---

## Briefing

Instead of verbose `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` expressions, modern SQL (PostgreSQL and SQLite 3.30+) supports the cleaner standard **`FILTER (WHERE ...)`** clause directly on any aggregate function!

## Objective

Trace the `GROUP BY` query with `FILTER (WHERE ...)` below and predict **every line of output** (header row followed by sorted sector rows).

## Concept

- `COUNT(*) FILTER (WHERE level = 'err')` counts only rows in the current group that satisfy `level = 'err'` (returning `0` when no rows match).
- `COALESCE(SUM(ms) FILTER (WHERE level = 'err'), 0)` sums `ms` only for error rows and turns `NULL` (when a group has zero errors) into `0`.

## Hints

1. Count all rows per sector before applying individual filters.
2. What does SUM return if its filter admits no rows?
3. Check how COALESCE handles that case.

## Setup

```sql
CREATE TABLE rpc_logs (
  id INTEGER PRIMARY KEY,
  sector TEXT NOT NULL,
  level TEXT NOT NULL,
  ms INTEGER NOT NULL
);

INSERT INTO rpc_logs (id, sector, level, ms) VALUES
  (1, 'north', 'ok',   20),
  (2, 'north', 'ok',   30),
  (3, 'north', 'warn', 40),
  (4, 'east',  'ok',   10),
  (5, 'east',  'err',  50);
```

## Program

```sql
SELECT
  sector,
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE level = 'err') AS errs,
  COALESCE(SUM(ms) FILTER (WHERE level = 'err'), 0) AS err_ms
FROM rpc_logs
GROUP BY sector
ORDER BY sector ASC;
```

## Output

```text
sector | total | errs | err_ms
east | 2 | 1 | 50
north | 3 | 0 | 0
```

## Restored

Pivot gallery `FILTER (WHERE ...)` trace verified — conditional aggregates pivot status counts and sums cleanly in a single scan.
