---
id: sql-safe-table-rebuild
kind: code
language: sql
title: Perform an atomic zero-data-loss SQLite table-rebuild schema migration
system: Migration bay
symbol: equipment
scene: tests
skills: sql-transactions
---

## Briefing

The probe archive stores temperatures as text and sometimes omits the sector. Practice the core of a SQLite table rebuild by moving these rows into a table with stricter rules.

## Objective

Write a transactional migration (`BEGIN; ... COMMIT;`) that replaces `legacy_probes` with a hardened `STRICT` table of the same name (`legacy_probes`):
1. Create `legacy_probes_new` as a `STRICT` table with:
   - `probe_id TEXT PRIMARY KEY`
   - `sector TEXT NOT NULL`
   - `temp_c REAL NOT NULL CHECK (temp_c >= -273.15)`
2. Copy all rows from `legacy_probes` into `legacy_probes_new`, converting `NULL` sectors to `'unassigned'` via `COALESCE(sector, 'unassigned')` and casting `temp_c` with `CAST(temp_c AS REAL)`.
3. `DROP TABLE legacy_probes;`
4. `ALTER TABLE legacy_probes_new RENAME TO legacy_probes;`
5. `COMMIT;`

## Concept

Create the replacement, copy the data, drop the old table and rename the replacement. Use one transaction and roll it back on error. The supplied temperatures are numeric strings. Validate unfamiliar inputs first because `CAST` can turn invalid text into zero.

This table has no dependent objects. In a full rebuild, record affected indexes, triggers and views and recreate them as needed. If foreign keys are enabled, disable them before `BEGIN` to avoid cascading deletes during the drop. Run `PRAGMA foreign_key_check` before committing, roll back on violations, then restore the original setting.

## Hints

1. Start with `BEGIN;` and create `legacy_probes_new (...) STRICT;`.
2. Copy data with `INSERT INTO legacy_probes_new (probe_id, sector, temp_c) SELECT probe_id, COALESCE(sector, 'unassigned'), CAST(temp_c AS REAL) FROM legacy_probes;`.
3. Drop `legacy_probes`, rename `legacy_probes_new` to `legacy_probes`, and `COMMIT;`.

## Setup

```sql
CREATE TABLE legacy_probes (
  probe_id TEXT PRIMARY KEY,
  sector TEXT,
  temp_c TEXT
);

INSERT INTO legacy_probes (probe_id, sector, temp_c) VALUES
  ('P-1', 'north', '18.5'),
  ('P-2', NULL,    '-40.0'),
  ('P-3', 'south', '22.25');
```

## Starter: guided

```diff
-  COALESCE(sector, 'unassigned'),
+  -- Which sector label should replace missing values during migration?
+  COALESCE(sector, 'unknown'),
```

## Starter: standard

```sql
-- Atomically rebuild legacy_probes into a STRICT table with COALESCE sector and REAL temp_c
```

## Starter: challenge

```sql
```

## Checks

```python
expect(
    "preserves and transforms all legacy rows into the rebuilt legacy_probes table",
    lambda: query("SELECT probe_id, sector, temp_c FROM legacy_probes ORDER BY probe_id ASC"),
    [
        ["P-1", "north", 18.5],
        ["P-2", "unassigned", -40.0],
        ["P-3", "south", 22.25],
    ],
)

def _test_strict_and_check():
    bad_type = False
    try:
        conn.execute("INSERT INTO legacy_probes VALUES ('P-9', 'east', 'hot')")
    except Exception:
        bad_type = True
    below_zero = False
    try:
        conn.execute("INSERT INTO legacy_probes VALUES ('P-10', 'east', -300.0)")
    except Exception:
        below_zero = True
    return [bad_type, below_zero]

expect(
    "enforces STRICT REAL type and CHECK (temp_c >= -273.15) after migration",
    _test_strict_and_check,
    [True, True],
)
```

## Hidden checks

```python
expect(
    "no leftover legacy_probes_new staging table remains",
    lambda: query("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'legacy_probes_new'"),
    [],
)

check(
    "wrapped migration inside BEGIN ... COMMIT with ALTER TABLE RENAME",
    lambda: sql_uses("BEGIN") and sql_uses("COMMIT") and sql_uses("RENAME"),
    "Wrap the table rebuild inside BEGIN; ... ALTER TABLE ... RENAME TO ...; COMMIT;.",
)

check(
    "require non-null sector and temp_c",
    lambda: {"sector", "temp_c"} <= {row[1] for row in query("PRAGMA table_info(legacy_probes)") if row[3]},
    "Use NOT NULL on sector and temp_c in the new table.",
)

def _failed_copy():
    conn.execute("DROP TABLE legacy_probes")
    conn.execute("CREATE TABLE legacy_probes (probe_id TEXT PRIMARY KEY, sector TEXT, temp_c TEXT)")
    conn.execute("INSERT INTO legacy_probes VALUES ('P-4', 'north', '-400')")
    try:
        run_user_sql()
    except sqlite3.IntegrityError:
        if not conn.in_transaction:
            return False
        conn.rollback()
        return query("SELECT probe_id, temp_c FROM legacy_probes") == [["P-4", "-400"]]
    return False

check(
    "a failed copy can be rolled back to the old table",
    _failed_copy,
    "Put BEGIN before the copy and COMMIT after the rename.",
)
```

## Solution

```sql
BEGIN;

CREATE TABLE legacy_probes_new (
  probe_id TEXT PRIMARY KEY,
  sector TEXT NOT NULL,
  temp_c REAL NOT NULL CHECK (temp_c >= -273.15)
) STRICT;

INSERT INTO legacy_probes_new (probe_id, sector, temp_c)
SELECT
  probe_id,
  COALESCE(sector, 'unassigned'),
  CAST(temp_c AS REAL)
FROM legacy_probes;

DROP TABLE legacy_probes;
ALTER TABLE legacy_probes_new RENAME TO legacy_probes;

COMMIT;
```

## Restored

Migration bay table rebuild complete — `legacy_probes` is now a clean `STRICT` table with zero lost telemetry records.
