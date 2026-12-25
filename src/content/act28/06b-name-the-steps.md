---
id: sql-name-the-steps
kind: code
language: sql
title: Name the steps
system: Totals desk
symbol: instrument
scene: tests
skills: sql-aggregations, sql-joins
---

## Briefing

The haulage crew wants to know which routes are busier than usual. "Usual" means the average of all the route totals, so you need the totals first, and then the average of those totals. One query inside another gets hard to read quickly. SQL lets you give each step a name.

## Objective

`trips` has one row per trip, with its `route` and the `crates` it carried. Write one query that starts with `WITH` and returns the routes whose total is **above** the average route total.

- `route`
- `total_crates`, the sum of `crates` for that route

Order by `total_crates` from highest to lowest, then by `route`.

With the sample trips, the route totals are 60, 30, 50 and 20. Their average is 40, so two routes qualify.

## Concept

`WITH` puts a name on the result of a query. The main query below it can then use that name like a table:

```sql
WITH crew_hours AS (
  SELECT crew_id, SUM(hours) AS total
  FROM shifts
  GROUP BY crew_id
)
SELECT crew_id, total
FROM crew_hours
WHERE total >= 40;
```

Read it from top to bottom: first the hours per crew, then the crews with 40 or more. The name is called a **common table expression**, or **CTE**. It exists only for this one query, and nothing is stored in the database.

A CTE is useful when you need the same step twice. The main query can read `crew_hours` in its `FROM`, and again in a subquery such as `(SELECT MAX(total) FROM crew_hours)`. Without the name, you'd write the grouped query out two times.

For several steps, write `WITH` once and put a comma between them. A later step can use an earlier one:

```sql
WITH first_step AS (...),
     second_step AS (SELECT ... FROM first_step)
SELECT ... FROM second_step;
```

The query from the last mission reads better this way too, with one named step for each total.

## Hints

1. Which step do you need twice, once for its rows and once for its average? Give that one a name.
2. The average of the route totals isn't the average of `trips.crates`. Take `AVG` over the named result, where every route has one row.
3. After `WITH route_totals AS (SELECT route, SUM(crates) AS total_crates FROM trips GROUP BY route)`, keep the rows `WHERE total_crates > (SELECT AVG(total_crates) FROM route_totals)`.

## Setup

```sql
CREATE TABLE trips (
  trip_id INTEGER PRIMARY KEY,
  route TEXT NOT NULL,
  crates INTEGER NOT NULL
);

INSERT INTO trips (trip_id, route, crates) VALUES
  (1, 'Lake', 25),
  (2, 'Lake', 25),
  (3, 'Ridge', 10),
  (4, 'Ridge', 20),
  (5, 'Ridge', 30),
  (6, 'Mine', 30),
  (7, 'Coast', 5),
  (8, 'Coast', 15);
```

## Starter: guided

```sql
WITH route_totals AS (
  SELECT route, SUM(crates) AS total_crates
  FROM trips
  GROUP BY route
)
SELECT route, total_crates
FROM route_totals
-- Is this the average trip or the average route?
WHERE total_crates > (SELECT AVG(crates) FROM trips)
ORDER BY total_crates DESC, route;
```

## Starter: standard

```sql
SELECT route, SUM(crates) AS total_crates
FROM trips
GROUP BY route;
```

## Starter: challenge

```sql
```

## Checks

```python
check("The query uses WITH", lambda: sql_uses("WITH"), "Start with WITH and a name for the route totals.")
expect("The two columns", lambda: columns, ["route", "total_crates"])
expect("Routes above the average route total", lambda: rows, [["Ridge", 60], ["Lake", 50]],
       "The route totals are 60, 30, 50 and 20. Compare each one with their average, 40.")
```

## Hidden checks

```python
def _at_the_average():
    # Totals become 60, 40, 50 and 10, so the average is still 40.
    conn.execute("INSERT INTO trips (trip_id, route, crates) VALUES (9, 'Mine', 10)")
    conn.execute("DELETE FROM trips WHERE trip_id = 7")
    conn.execute("UPDATE trips SET crates = 10 WHERE trip_id = 8")
    return run_user_sql()

expect("A route exactly at the average is left out", _at_the_average, [["Ridge", 60], ["Lake", 50]], "Above means more than the average.")

def _tie():
    conn.execute("INSERT INTO trips (trip_id, route, crates) VALUES (10, 'Alder', 60)")
    return run_user_sql()

expect("Equal totals go in route order", _tie, [["Alder", 60], ["Ridge", 60], ["Lake", 50]])
```

## Solution

```sql
WITH route_totals AS (
  SELECT route, SUM(crates) AS total_crates
  FROM trips
  GROUP BY route
)
SELECT route, total_crates
FROM route_totals
WHERE total_crates > (SELECT AVG(total_crates) FROM route_totals)
ORDER BY total_crates DESC, route;
```

## Restored

Ridge and Lake get a second hauler. The crew can read the query from top to bottom and check each step on its own.
