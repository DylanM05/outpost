---
id: maintenance-sql-retire-route
language: sql
title: Retire a route and keep its history
system: Rate archive
symbol: controller
scene: tests
skills: sql-history
reviewSkill: sql-history
prerequisite: sql-switch-frequency
---

## Briefing

The north route closes on April 1. The last retirement script stamped the closing date on every version of the route, including ones that had already ended.

## Objective

Write a statement that closes route `N`'s open version on `2026-04-01`. Don't add a new version, and leave every other row as it is.

## Concept

Only the open version has a missing end.

## Hints

1. Which rows does `WHERE route = 'N'` match?

## Setup

```sql
CREATE TABLE routes (route TEXT NOT NULL, stops INTEGER NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT);
INSERT INTO routes VALUES
  ('N', 4, '2025-06-01', '2026-01-01'),
  ('N', 5, '2026-01-01', NULL),
  ('S', 3, '2025-09-01', NULL);
```

## Starter

```sql
UPDATE routes SET valid_to = '2026-04-01' WHERE route = 'N';
```

## Checks

```python
expect("Leave no open version of route N",
       lambda: query("SELECT COUNT(*) FROM routes WHERE route = 'N' AND valid_to IS NULL"), [[0]])
expect("Keep route N's earlier history",
       lambda: query("SELECT stops, valid_from, valid_to FROM routes WHERE route = 'N' ORDER BY valid_from"),
       [[4, "2025-06-01", "2026-01-01"], [5, "2026-01-01", "2026-04-01"]])
```

## Hidden checks

```python
expect("Leave route S open", lambda: query("SELECT valid_to FROM routes WHERE route = 'S'"), [[None]])
```

## Solution

```sql
UPDATE routes
SET valid_to = '2026-04-01'
WHERE route = 'N' AND valid_to IS NULL;
```

## Restored

Route N closes on April 1. Its 2025 timetable is still on file.
