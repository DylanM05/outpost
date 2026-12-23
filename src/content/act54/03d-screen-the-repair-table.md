---
id: screen-the-repair-table
language: sql
title: The repair table
system: Screening room
symbol: equipment
scene: tests
skills: interviewing, sql
---

## Briefing

The last screen is a database and a question from the workshop lead: "How much repair time did each station need in December?" Look at the tables before you write the query. The stations with nothing to report matter too.

## Objective

Write one `SELECT` that returns a row for **every** station, with these columns in this order:

1. `station`, the station's name
2. `repairs`, how many repairs it had in December 2026
3. `minutes`, the total minutes those repairs took

A station with no December repairs shows `0` and `0`. `day` is text such as `'2026-12-05'`. A repair that's still open has `NULL` minutes: count it, and add nothing to the total.

Two stations can share a name, and each still gets its own row. Put the most minutes first. Stations with equal minutes are in alphabetical order.

## Concept

Restate the question as "one row for each what?". Here it's one row per station, whether or not it had repairs. Then check each step of your query against that sentence, because any step can quietly drop rows.

Work one station out by hand from the seed data, and compare it with your result. Choose an awkward one: no repairs, or only an open one.

## Hints

1. Start from the table that has every row you need in the answer. Which station would disappear if you began with `repairs`?
2. Think about when the December rule is applied. For a station with no repairs, `day` is `NULL`, and a `WHERE` on `day` removes that row.
3. Use `LEFT JOIN repairs r ON r.station_id = s.id AND r.day >= '2026-12-01' AND r.day < '2027-01-01'`, then `COUNT(r.id)` and `COALESCE(SUM(r.minutes), 0)`, grouped by station.

## Setup

```sql
CREATE TABLE stations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE repairs (
  id INTEGER PRIMARY KEY,
  station_id INTEGER NOT NULL REFERENCES stations(id),
  day TEXT NOT NULL,
  minutes INTEGER
);

INSERT INTO stations (id, name) VALUES
  (1, 'Pier'), (2, 'Mast'), (3, 'Hut'), (4, 'Cave');

INSERT INTO repairs (id, station_id, day, minutes) VALUES
  (1, 1, '2026-12-01', 30),
  (2, 1, '2026-12-14', 45),
  (3, 2, '2026-11-30', 90),
  (4, 2, '2026-12-31', 80),
  (5, 3, '2026-12-09', NULL);
```

## Starter: guided

```sql
SELECT
  s.name AS station,
  COUNT(r.id) AS repairs,
  COALESCE(SUM(r.minutes), 0) AS minutes
FROM stations s
LEFT JOIN repairs r
  ON r.station_id = s.id
-- What is r.day for a station with no repairs at all?
WHERE r.day >= '2026-12-01' AND r.day < '2027-01-01'
GROUP BY s.id, s.name
ORDER BY minutes DESC, station ASC;
```

## Starter: standard

```sql
SELECT name FROM stations;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Three columns, in order", lambda: columns, ["station", "repairs", "minutes"])
expect("Every station, busiest first", lambda: rows, [["Mast", 1, 80], ["Pier", 2, 75], ["Cave", 0, 0], ["Hut", 1, 0]])
```

## Hidden checks

```python
def _more_data():
    conn.execute("INSERT INTO stations VALUES (5, 'Ridge'), (6, 'Annex'), (7, 'Pier')")
    conn.execute("""INSERT INTO repairs VALUES
        (6, 5, '2025-12-10', 500), (7, 5, '2027-01-01', 500), (8, 6, '2026-12-20', 60), (9, 6, '2026-12-21', NULL),
        (10, 6, '2026-12-22', 20), (11, 7, '2026-12-02', 10)""")
    return run_user_sql()


expect("New stations, other years, ties and a shared name", _more_data,
       [["Annex", 3, 80], ["Mast", 1, 80], ["Pier", 2, 75], ["Pier", 1, 10], ["Cave", 0, 0], ["Hut", 1, 0], ["Ridge", 0, 0]],
       "Two stations can share a name, so group by the station's id too.")
```

## Solution

```sql
SELECT
  s.name AS station,
  COUNT(r.id) AS repairs,
  COALESCE(SUM(r.minutes), 0) AS minutes
FROM stations s
LEFT JOIN repairs r
  ON r.station_id = s.id
  AND r.day >= '2026-12-01'
  AND r.day < '2027-01-01'
GROUP BY s.id, s.name
ORDER BY minutes DESC, station ASC;
```

## Restored

The workshop lead sees every station, including the one that needed nothing. A missing row would have looked like a mistake, or worse, gone unnoticed.
