---
id: maintenance-sql-lead-on-duty
language: sql
title: Name the crew lead on each incident date
system: Rate archive
symbol: controller
scene: tests
skills: sql-history
reviewSkill: sql-history
prerequisite: sql-switch-frequency
---

## Briefing

The incident report names today's crew lead on every incident, including ones from before that lead arrived.

## Objective

Return `incident` and `lead` for each incident, ordered by `incident`. `lead` is the person from the `leads` row with the latest `since` on or before the incident's `day`.

## Concept

Look up history as of each event's own date.

## Hints

1. Filter `leads` by the incident's day inside the subquery.
2. A lead who starts on the incident's day was already on duty.

## Setup

```sql
CREATE TABLE leads (since TEXT PRIMARY KEY, person TEXT NOT NULL);
CREATE TABLE incidents (incident INTEGER PRIMARY KEY, day TEXT NOT NULL);
INSERT INTO leads VALUES ('2026-01-01', 'Mara'), ('2026-02-10', 'Oskar'), ('2026-03-01', 'Lin');
INSERT INTO incidents VALUES (1, '2026-01-15'), (2, '2026-02-10'), (3, '2026-03-04');
```

## Starter

```sql
SELECT i.incident, (SELECT person FROM leads ORDER BY since DESC LIMIT 1) AS lead
FROM incidents AS i
ORDER BY i.incident;
```

## Checks

```python
expect("Return incident and lead", lambda: columns, ["incident", "lead"])
expect("Name the lead on duty that day", lambda: rows, [[1, "Mara"], [2, "Oskar"], [3, "Lin"]])
```

## Hidden checks

```python
def _late_record():
    conn.execute("INSERT INTO leads VALUES ('2026-01-10', 'Pia')")
    return run_user_sql()

expect("Use a lead recorded after the fact", _late_record, [[1, "Pia"], [2, "Oskar"], [3, "Lin"]])
```

## Solution

```sql
SELECT
  i.incident,
  (SELECT l.person FROM leads AS l WHERE l.since <= i.day ORDER BY l.since DESC LIMIT 1) AS lead
FROM incidents AS i
ORDER BY i.incident;
```

## Restored

Each incident names the lead who was actually on duty.
