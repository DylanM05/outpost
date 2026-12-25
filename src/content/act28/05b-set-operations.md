---
id: sql-set-operations
kind: code
language: sql
title: Reconcile primary and backup manifests with EXCEPT and UNION
system: Subquery loom
symbol: controller
scene: tests
skills: sql-queries, sql-joins
---

## Briefing

After a failover drill, `primary_manifest` and `backup_manifest` drifted out of sync, and several part codes are listed in `quarantined_parts`. The subquery loom needs a single reconciliation query using SQL set operations (`EXCEPT`, `INTERSECT`, `UNION`) to label every active (non-quarantined) discrepancy between the two manifests.

## Objective

Write a query using `EXCEPT` and `UNION` (or `UNION ALL`) that returns `(part_code, discrepancy)` ordered by `part_code ASC` for all parts that appear in **only one** of `primary_manifest` or `backup_manifest`, excluding any `part_code` present in `quarantined_parts`:
- Parts in `primary_manifest` that are **not** in `backup_manifest` and **not** in `quarantined_parts` get `discrepancy = 'PRIMARY_ONLY'`.
- Parts in `backup_manifest` that are **not** in `primary_manifest` and **not** in `quarantined_parts` get `discrepancy = 'BACKUP_ONLY'`.

## Concept

- Set operations combine the result sets of two `SELECT` queries with matching column counts:
  - `A UNION B` — rows in `A` or `B` (deduplicated; `UNION ALL` keeps duplicates).
  - `A INTERSECT B` — rows present in both `A` and `B`.
  - `A EXCEPT B` — rows in `A` that are **not** in `B` (deduplicated).
- SQLite evaluates compound queries from left to right. Put each difference in its own subquery so the second subtraction only affects its own manifest.
- Combine the two `EXCEPT` differences with `UNION` / `UNION ALL` and end with `ORDER BY part_code ASC`.

## Hints

1. Find the parts unique to each manifest separately.
2. Remove quarantined parts from each result before applying its label.
3. Combine the labeled rows and sort the final result.

## Setup

```sql
CREATE TABLE primary_manifest (
  part_code TEXT NOT NULL
);

CREATE TABLE backup_manifest (
  part_code TEXT NOT NULL
);

CREATE TABLE quarantined_parts (
  part_code TEXT PRIMARY KEY
);

INSERT INTO primary_manifest (part_code) VALUES
  ('PT-10'),
  ('PT-10'),
  ('PT-20'),
  ('PT-30'),
  ('PT-40');

INSERT INTO backup_manifest (part_code) VALUES
  ('PT-20'),
  ('PT-50'),
  ('PT-60');

INSERT INTO quarantined_parts (part_code) VALUES
  ('PT-40'),
  ('PT-60');
```

## Starter: guided

```sql
SELECT part_code, 'PRIMARY_ONLY' AS discrepancy
FROM (
  SELECT part_code FROM primary_manifest
  EXCEPT
  SELECT part_code FROM backup_manifest
  EXCEPT
  SELECT part_code FROM quarantined_parts
)
UNION ALL
SELECT part_code, 'BACKUP_ONLY' AS discrepancy
FROM (
  SELECT part_code FROM backup_manifest
  EXCEPT
  SELECT part_code FROM primary_manifest
  -- Check whether PT-60 belongs in the reconciliation report.
)
ORDER BY part_code ASC;
```

## Starter: standard

```sql
SELECT part_code FROM primary_manifest;
```

## Starter: challenge

```sql
```

## Checks

```python
expect(
    "projects part_code and discrepancy",
    lambda: columns,
    ["part_code", "discrepancy"],
)

expect(
    "identifies deduplicated non-quarantined manifest discrepancies",
    lambda: rows,
    [
        ["PT-10", "PRIMARY_ONLY"],
        ["PT-30", "PRIMARY_ONLY"],
        ["PT-50", "BACKUP_ONLY"],
    ],
)

check(
    "uses SQL set operations (UNION / EXCEPT)",
    lambda: sql_uses("UNION") and sql_uses("EXCEPT"),
    "Use UNION and EXCEPT to combine and diff the manifest tables.",
)
```

## Hidden checks

```python
def _test_manifest_sync():
    conn.execute("INSERT INTO backup_manifest (part_code) VALUES ('PT-30'), ('PT-70')")
    return run_user_sql()

expect(
    "updates discrepancies when PT-30 is synced and PT-70 is added to backup_manifest",
    _test_manifest_sync,
    [
        ["PT-10", "PRIMARY_ONLY"],
        ["PT-50", "BACKUP_ONLY"],
        ["PT-70", "BACKUP_ONLY"],
    ],
)

def _test_mixed_order():
    conn.execute("INSERT INTO backup_manifest (part_code) VALUES ('PT-05')")
    return run_user_sql()[0]

expect("sorts parts from both manifests together", _test_mixed_order, ["PT-05", "BACKUP_ONLY"])
```

## Solution

```sql
SELECT part_code, 'PRIMARY_ONLY' AS discrepancy
FROM (
  SELECT part_code FROM primary_manifest
  EXCEPT
  SELECT part_code FROM backup_manifest
  EXCEPT
  SELECT part_code FROM quarantined_parts
)
UNION ALL
SELECT part_code, 'BACKUP_ONLY' AS discrepancy
FROM (
  SELECT part_code FROM backup_manifest
  EXCEPT
  SELECT part_code FROM primary_manifest
  EXCEPT
  SELECT part_code FROM quarantined_parts
)
ORDER BY part_code ASC;
```

## Restored

Subquery loom manifest reconciliation online — symmetric set differences now surface unquarantined drift between primary and backup catalogs.
