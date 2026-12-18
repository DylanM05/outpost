---
id: maintenance-sql-count-visits
language: sql
title: Stop counting the same visit twice
system: Join bridge
symbol: equipment
scene: tests
skills: sql-joins
reviewSkill: sql-joins
prerequisite: sql-multi-join-rollup
---

## Briefing

The maintenance report gained a parts column. Now a visit that used three parts appears to be three visits.

## Objective

Return `site_id`, `visits` and `units` for every site, ordered by `site_id`. Count each visit once, including visits without parts. Sum every part quantity, even when two quantities match. Show zero for missing totals.

## Concept

Inspect the rows a join produces before applying an aggregate.

## Hints

1. Identify which column uniquely names a visit.
2. Count distinct visit IDs. Equal quantities can belong to different parts, so sum all quantities.

## Setup

```sql
CREATE TABLE sites (site_id TEXT PRIMARY KEY);
CREATE TABLE visits (visit_id INTEGER PRIMARY KEY, site_id TEXT);
CREATE TABLE parts (visit_id INTEGER, qty INTEGER);
INSERT INTO sites VALUES ('A'), ('B'), ('C');
INSERT INTO visits VALUES (1, 'A'), (2, 'A'), (3, 'B');
INSERT INTO parts VALUES (1, 2), (1, 2), (2, 3);
```

## Starter

```sql
SELECT s.site_id, COUNT(v.visit_id) AS visits, COALESCE(SUM(p.qty), 0) AS units
FROM sites s
LEFT JOIN visits v ON s.site_id = v.site_id
LEFT JOIN parts p ON p.visit_id = v.visit_id
GROUP BY s.site_id
ORDER BY s.site_id;
```

## Checks

```python
expect("Name the report columns", lambda: columns, ["site_id", "visits", "units"])
expect("Count visits once and include quiet sites", lambda: rows, [["A", 2, 7], ["B", 1, 0], ["C", 0, 0]])
```

## Hidden checks

```python
def add_work():
    conn.execute("INSERT INTO visits VALUES (4, 'C'), (5, 'C')")
    conn.execute("INSERT INTO parts VALUES (3, 1), (4, 1), (4, 1), (4, 1)")
    return run_user_sql()
expect("Handle multiple identical quantities and a visit without parts", add_work, [["A", 2, 7], ["B", 1, 1], ["C", 2, 3]])
```

## Solution

```sql
SELECT s.site_id, COUNT(DISTINCT v.visit_id) AS visits, COALESCE(SUM(p.qty), 0) AS units
FROM sites s
LEFT JOIN visits v ON s.site_id = v.site_id
LEFT JOIN parts p ON p.visit_id = v.visit_id
GROUP BY s.site_id
ORDER BY s.site_id;
```

## Restored

The crew can compare the number of visits with the quantity of parts used at each site.
