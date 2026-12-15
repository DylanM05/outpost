---
id: maintenance-sql-merge-part-codes
language: sql
title: Merge part codes typed three ways
system: Intake desk
symbol: instrument
scene: tests
skills: sql-data-cleaning
reviewSkill: sql-data-cleaning
prerequisite: sql-clean-callsigns
---

## Briefing

The parts ledger lists `VX-12`, `vx12` and ` Vx-12 ` as different parts, so the stock count is split three ways.

## Objective

Return `code` and `qty`, ordered by `code`. A code is cleaned by trimming spaces, removing hyphens and converting to upper case. `qty` is the total quantity for each cleaned code.

## Concept

Apply every cleanup step in one expression, and group by that expression.

## Hints

1. `REPLACE(text, '-', '')` removes hyphens.
2. Group by the full expression, not the alias.

## Setup

```sql
CREATE TABLE parts (id INTEGER PRIMARY KEY, code TEXT NOT NULL, qty INTEGER NOT NULL);
INSERT INTO parts (code, qty) VALUES ('VX-12', 3), ('vx12', 2), (' Vx-12 ', 1), ('BR-7', 4);
```

## Starter

```sql
SELECT UPPER(TRIM(code)) AS code, SUM(qty) AS qty
FROM parts
GROUP BY UPPER(TRIM(code))
ORDER BY code;
```

## Checks

```python
expect("Return code and qty", lambda: columns, ["code", "qty"])
expect("Merge every spelling", lambda: rows, [["BR7", 4], ["VX12", 6]])
```

## Hidden checks

```python
def _more():
    conn.execute("INSERT INTO parts (code, qty) VALUES ('br7', 1), ('Q-1-A', 2)")
    return run_user_sql()

expect("Remove every hyphen", _more, [["BR7", 5], ["Q1A", 2], ["VX12", 6]])
```

## Solution

```sql
SELECT UPPER(REPLACE(TRIM(code), '-', '')) AS code, SUM(qty) AS qty
FROM parts
GROUP BY UPPER(REPLACE(TRIM(code), '-', ''))
ORDER BY code;
```

## Restored

Six VX-12 units now show as one line in the ledger.
