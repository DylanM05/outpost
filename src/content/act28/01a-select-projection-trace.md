---
id: sql-select-projection-trace
kind: predict
language: sql
title: Trace SELECT projection, column aliases, and ORDER BY LIMIT
system: Catalog desk
symbol: instrument
scene: console
skills: sql-queries, reading-code
---

## Briefing

Welcome to the query vault, where the outpost keeps its records in a SQL database. You'll read and write the queries themselves here, with no Python around them.

If you've come from the exchange, you've met `SELECT`, `WHERE` and `GROUP BY` already. The first few missions go over them quickly, and then the queries get longer than the ones you wrote there. If SQL is new to you, this is a fine place to start. A **table** holds rows, like a sheet with named columns, and a **query** asks a question about them. Each clause is explained when you first need it.

Start by reading one query and working out its answer by hand. It keeps some rows with `WHERE`, names its columns with `AS`, sorts with `ORDER BY` and stops after a few rows with `LIMIT`.

## Objective

Read the schema setup and the `SELECT` query in `## Program`, then predict **every line of output** (starting with the `" | "`-separated column header row, followed by each result row).

## Concept

- A SQL query executes logically in this order:
  1. `FROM beacons` — loads rows from the source table.
  2. `WHERE online = 1` — keeps only rows where the predicate is true.
  3. `SELECT code AS beacon, sector, kw * 2 AS boost_kw` — projects expressions and assigns output column names (`AS`).
  4. `ORDER BY kw DESC, code ASC` — sorts matching rows (highest `kw` first, breaking ties alphabetically by `code`).
  5. `LIMIT 3` — keeps only the first 3 rows after sorting.
- The SQL harness prints the column headers joined by `" | "` on line 1, followed by each row's values joined by `" | "`.

## Hints

1. Cross out offline beacons first.
2. Use the second sort column to break ties before applying LIMIT.
3. Apply the projection to each remaining row and include the column headers.

## Setup

```sql
CREATE TABLE beacons (
  code TEXT PRIMARY KEY,
  sector TEXT NOT NULL,
  kw INTEGER NOT NULL,
  online INTEGER NOT NULL
);

INSERT INTO beacons (code, sector, kw, online) VALUES
  ('B-01', 'north', 120, 1),
  ('B-02', 'south', 200, 0),
  ('B-03', 'east',  150, 1),
  ('B-04', 'north', 120, 1),
  ('B-05', 'west',   90, 1);
```

## Program

```sql
SELECT
  code AS beacon,
  sector,
  kw * 2 AS boost_kw
FROM beacons
WHERE online = 1
ORDER BY kw DESC, code ASC
LIMIT 3;
```

## Output

```text
beacon | sector | boost_kw
B-03 | east | 300
B-01 | north | 240
B-04 | north | 240
```

## Restored

Catalog desk projection trace verified — `WHERE` filters before `ORDER BY` and `LIMIT`, and `AS` aliases label the output columns.
