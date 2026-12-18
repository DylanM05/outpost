---
id: maintenance-sql-badge-at-door
language: sql
title: Check which badge was valid at the door
system: Rate archive
symbol: controller
scene: tests
skills: sql-history
reviewSkill: sql-history
prerequisite: sql-switch-frequency
---

## Briefing

The door audit flags every entry made with a current badge as unauthorized. Current badges have no expiry date yet.

## Objective

Return `entry` and `holder` for each door entry made with a badge that was valid at that moment, ordered by `entry`. A badge is valid from `valid_from` up to, but not including, `valid_to`. A `NULL` `valid_to` means it hasn't expired.

## Concept

Treat a missing end as "still open" before comparing.

## Hints

1. Which badge rows have no `valid_to`?
2. An entry at the exact expiry time is too late.

## Setup

```sql
CREATE TABLE badges (badge TEXT NOT NULL, holder TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT);
CREATE TABLE entries (entry INTEGER PRIMARY KEY, badge TEXT NOT NULL, at TEXT NOT NULL);
INSERT INTO badges VALUES
  ('B1', 'Ines', '2026-01-01', '2026-03-01'),
  ('B1', 'Tomas', '2026-03-01', NULL),
  ('B2', 'Ada', '2026-02-01', NULL);
INSERT INTO entries VALUES (1, 'B1', '2026-02-20'), (2, 'B1', '2026-03-05'), (3, 'B2', '2026-03-06');
```

## Starter

```sql
SELECT e.entry, b.holder
FROM entries AS e
JOIN badges AS b
  ON b.badge = e.badge
 AND e.at >= b.valid_from
 AND e.at < b.valid_to
ORDER BY e.entry;
```

## Checks

```python
expect("Return entry and holder", lambda: columns, ["entry", "holder"])
expect("Match entries to badges valid at the time", lambda: rows, [[1, "Ines"], [2, "Tomas"], [3, "Ada"]])
```

## Hidden checks

```python
def _boundary():
    conn.execute("INSERT INTO entries VALUES (4, 'B1', '2026-03-01'), (5, 'B3', '2026-03-02')")
    return run_user_sql()

expect("Hand over at the boundary and skip unknown badges", _boundary,
       [[1, "Ines"], [2, "Tomas"], [3, "Ada"], [4, "Tomas"]])
```

## Solution

```sql
SELECT e.entry, b.holder
FROM entries AS e
JOIN badges AS b
  ON b.badge = e.badge
 AND e.at >= b.valid_from
 AND e.at < COALESCE(b.valid_to, '9999-12-31')
ORDER BY e.entry;
```

## Restored

The audit clears Tomas and Ada.
