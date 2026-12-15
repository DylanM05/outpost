---
id: maintenance-sql-generated-column
language: sql
title: Define a STRICT battery_packs table with a stored GENERATED ALWAYS watt-hour column
system: Migration bay
symbol: equipment
scene: tests
skills: sql-transactions
reviewSkill: sql-transactions
prerequisite: sql-safe-table-rebuild
---

## Briefing

`battery_packs` stores nominal voltage (`volts`) and amp-hours (`ah`). Add a `STRICT` table with an automatically computed `wh` (`volts * ah`) stored generated column so capacity never drifts out of sync.

## Objective

Create a `STRICT` table named `battery_packs`. Use `pack_id` as a text primary key. Require positive integers for both `volts` and `ah`. Define `wh` as a stored generated integer column equal to their product.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A positive-value check alone allows NULL. Add a separate constraint for missing measurements.
2. Choose the generated-column option that saves the computed value on disk.

## Setup

```sql
-- Fresh database ready for battery_packs.
```

## Starter

```sql
```

## Checks

```python
def _test_pack():
    conn.execute("INSERT INTO battery_packs (pack_id, volts, ah) VALUES ('BP-1', 48, 20)")
    conn.execute("UPDATE battery_packs SET ah = 25 WHERE pack_id = 'BP-1'")
    return query("SELECT pack_id, volts, ah, wh FROM battery_packs")

expect(
    "computes and updates wh automatically",
    _test_pack,
    [["BP-1", 48, 25, 1200]],
)
```

## Hidden checks

```python
import sqlite3

def _test_strict():
    try:
        conn.execute("INSERT INTO battery_packs (pack_id, volts, ah) VALUES ('BP-2', 'forty-eight', 10)")
        return False
    except sqlite3.IntegrityError:
        return True

check(
    "rejects non-integer volts in STRICT mode",
    _test_strict,
    "Place STRICT after the closing parenthesis of the table definition.",
)

def _reject_pack(volts, ah):
    try:
        conn.execute("INSERT INTO battery_packs (pack_id, volts, ah) VALUES (?, ?, ?)", (f"bad-{volts}-{ah}", volts, ah))
    except sqlite3.IntegrityError:
        return True
    return False

check("requires positive volts", lambda: _reject_pack(0, 10) and _reject_pack(-1, 10))
check("requires positive amp-hours", lambda: _reject_pack(12, 0) and _reject_pack(12, -1))
check("requires both measurements", lambda: _reject_pack(None, 10) and _reject_pack(12, None))
check("stores the generated wh column", lambda: any(row[1] == "wh" and row[6] == 3 for row in conn.execute("PRAGMA table_xinfo(battery_packs)")))
check("requires pack_id as the primary key", lambda: [r[1] for r in conn.execute("PRAGMA table_info(battery_packs)") if r[5]] == ["pack_id"])
```

## Solution

```sql
CREATE TABLE battery_packs (
  pack_id TEXT PRIMARY KEY,
  volts INT NOT NULL CHECK (volts > 0),
  ah INT NOT NULL CHECK (ah > 0),
  wh INT GENERATED ALWAYS AS (volts * ah) STORED
) STRICT;
```

## Restored

Migration bay battery schema restored — watt-hours stay automatically synchronized under `STRICT` type rules.
