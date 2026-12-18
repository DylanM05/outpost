---
id: maintenance-sql-uninspected-tanks
language: sql
title: Find the tanks nobody inspected
system: Intake desk
symbol: instrument
scene: tests
skills: sql-data-cleaning
reviewSkill: sql-data-cleaning
prerequisite: sql-clean-callsigns
---

## Briefing

An inspector filed a report without a tank number. Since then, the overdue list has been empty.

## Objective

Return the `name` of every tank with no inspection, ordered by `name`. Inspections with a missing `tank_id` don't belong to any tank.

## Concept

Check what the subquery returns before trusting `NOT IN`.

## Hints

1. Look for `NULL` in `inspections.tank_id`.
2. Ask whether a matching inspection exists for each tank.

## Setup

```sql
CREATE TABLE tanks (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE inspections (id INTEGER PRIMARY KEY, tank_id INTEGER);
INSERT INTO tanks VALUES (1, 'Brine'), (2, 'Diesel'), (3, 'Water'), (4, 'Acid');
INSERT INTO inspections (tank_id) VALUES (2), (NULL), (2);
```

## Starter

```sql
SELECT name
FROM tanks
WHERE id NOT IN (SELECT tank_id FROM inspections)
ORDER BY name;
```

## Checks

```python
expect("Return name", lambda: columns, ["name"])
expect("List every uninspected tank", lambda: rows, [["Acid"], ["Brine"], ["Water"]])
```

## Hidden checks

```python
def _clean_log():
    conn.execute("DELETE FROM inspections WHERE tank_id IS NULL")
    conn.execute("INSERT INTO inspections (tank_id) VALUES (4)")
    return run_user_sql()

expect("Still work when the log has no blanks", _clean_log, [["Brine"], ["Water"]])
```

## Solution

```sql
SELECT t.name
FROM tanks AS t
WHERE NOT EXISTS (SELECT 1 FROM inspections AS i WHERE i.tank_id = t.id)
ORDER BY t.name;
```

## Restored

Three tanks go back on the inspection list.
