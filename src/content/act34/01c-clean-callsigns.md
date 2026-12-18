---
id: sql-clean-callsigns
kind: code
language: sql
title: Count contacts after cleaning callsigns
system: Intake desk
symbol: instrument
scene: tests
skills: sql-data-cleaning
---

## Briefing

The contact log was typed by hand. `KITE`, `kite` and ` Kite ` are the same station, but the weekly report counts them separately. Some rows have a blank callsign, and some have none at all.

## Objective

Return `callsign` and `contacts`, ordered by `callsign`. Trim spaces and convert to upper case before grouping. Leave out rows whose callsign is `NULL` or blank after trimming.

## Concept

Clean a value with the same expression in `SELECT` and `GROUP BY`. When an alias has the same name as a column, SQLite's `GROUP BY` uses the original column, so repeat the expression instead of relying on the alias. `NULLIF(x, '')` turns an empty string into `NULL`, so a blank and a missing callsign can be filtered with one `IS NOT NULL` test.

## Hints

1. Run the starter and look for a station that appears more than once.
2. `UPPER(TRIM(callsign))` gives every spelling one form.
3. Filter in `WHERE`, before the rows are grouped.

## Setup

```sql
CREATE TABLE contacts (id INTEGER PRIMARY KEY, callsign TEXT, heard_at TEXT NOT NULL);

INSERT INTO contacts (callsign, heard_at) VALUES
  ('KITE', '06:00'),
  ('kite', '06:20'),
  ('GULL', '07:10'),
  (' Kite ', '08:00'),
  ('', '08:30'),
  (NULL, '09:00');
```

## Starter: guided

```sql
SELECT UPPER(TRIM(callsign)) AS callsign, COUNT(*) AS contacts
FROM contacts
WHERE NULLIF(TRIM(callsign), '') IS NOT NULL
GROUP BY callsign
ORDER BY callsign;
```

## Starter: standard

```sql
-- Group by the cleaned callsign and skip empty ones.
SELECT callsign, COUNT(*) AS contacts
FROM contacts
GROUP BY callsign;
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Return callsign and contacts", lambda: columns, ["callsign", "contacts"])
expect("Leave out blank and missing callsigns", lambda: [r for r in rows if r[0] in (None, "")], [])
expect("Merge every spelling of a station", lambda: rows, [["GULL", 1], ["KITE", 3]])
```

## Hidden checks

```python
def _more():
    conn.execute("INSERT INTO contacts (callsign, heard_at) VALUES ('   ', '10:00'), ('gull', '10:30'), ('HERON ', '11:00')")
    return run_user_sql()

expect("Handle whitespace-only names and new stations", _more, [["GULL", 2], ["HERON", 1], ["KITE", 3]])
```

## Solution

```sql
SELECT UPPER(TRIM(callsign)) AS callsign, COUNT(*) AS contacts
FROM contacts
WHERE NULLIF(TRIM(callsign), '') IS NOT NULL
GROUP BY UPPER(TRIM(callsign))
ORDER BY callsign;
```

## Restored

Kite's three contacts are now counted together.
