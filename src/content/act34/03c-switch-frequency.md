---
id: sql-switch-frequency
kind: code
language: sql
title: Switch a frequency without erasing the past
system: Rate archive
symbol: controller
scene: tests
skills: sql-history
---

## Briefing

Kite moves to 126.0 on March 20. Last time someone changed a frequency, they rewrote every row for the station, and the logs from January began pointing at the wrong channel.

## Objective

Write the statements that move `KITE` to `126.0` from `2026-03-20`:

- Close Kite's current version by setting its `valid_to` to `2026-03-20`.
- Insert the new version with `valid_from` `2026-03-20` and no `valid_to`.

Change no other rows. Run both statements in one transaction so nobody sees Kite with no current frequency.

## Concept

A history table never edits the past. A change closes the open version and adds a new one. The open version is the row whose `valid_to IS NULL`, so put that test in the `UPDATE`.

`BEGIN` and `COMMIT` around the two statements make them take effect together.

## Hints

1. Run the starter and compare Kite's January row with the setup.
2. Which rows does `WHERE station = 'KITE'` match?

## Setup

```sql
CREATE TABLE freqs (
  station TEXT NOT NULL,
  freq REAL NOT NULL,
  valid_from TEXT NOT NULL,
  valid_to TEXT
);

INSERT INTO freqs VALUES
  ('KITE', 121.5, '2026-01-01', '2026-03-01'),
  ('KITE', 124.0, '2026-03-01', NULL),
  ('GULL', 118.2, '2026-02-01', NULL);
```

## Starter: guided

```sql
BEGIN;
UPDATE freqs SET valid_to = '2026-03-20' WHERE station = 'KITE';
INSERT INTO freqs VALUES ('KITE', 126.0, '2026-03-20', NULL);
COMMIT;
```

## Starter: standard

```sql
-- Close Kite's open version, then insert the new one.
```

## Starter: challenge

```sql
```

## Checks

```python
expect("Keep one current version per station",
       lambda: query("SELECT station, COUNT(*) FROM freqs WHERE valid_to IS NULL GROUP BY station ORDER BY station"),
       [["GULL", 1], ["KITE", 1]])
expect("Start 126.0 on March 20",
       lambda: query("SELECT freq, valid_from FROM freqs WHERE station = 'KITE' AND valid_to IS NULL"),
       [[126.0, "2026-03-20"]])
expect("Leave Kite's earlier history unchanged",
       lambda: query("SELECT freq, valid_from, valid_to FROM freqs WHERE station = 'KITE' ORDER BY valid_from"),
       [[121.5, "2026-01-01", "2026-03-01"], [124.0, "2026-03-01", "2026-03-20"], [126.0, "2026-03-20", None]])
```

## Hidden checks

```python
expect("Leave other stations alone",
       lambda: query("SELECT freq, valid_from, valid_to FROM freqs WHERE station = 'GULL'"),
       [[118.2, "2026-02-01", None]])
expect("Finish the transaction", lambda: conn.in_transaction, False)

def _rollback_switch():
    # Restore the starting rows and simulate an unavailable frequency.
    conn.execute("DELETE FROM freqs WHERE station = 'KITE' AND valid_from = '2026-03-20'")
    conn.execute("UPDATE freqs SET valid_to = NULL WHERE station = 'KITE' AND valid_from = '2026-03-01'")
    conn.execute("""CREATE TEMP TRIGGER reject_new_frequency BEFORE INSERT ON freqs
                    BEGIN SELECT RAISE(ABORT, 'frequency unavailable'); END""")
    try:
        run_user_sql()
    except sqlite3.IntegrityError:
        conn.rollback()
        return query("SELECT freq FROM freqs WHERE station = 'KITE' AND valid_to IS NULL")
    return []

expect("A failed insert can roll back the closure of the old frequency", _rollback_switch, [[124.0]])
```

## Solution

```sql
BEGIN;
UPDATE freqs
SET valid_to = '2026-03-20'
WHERE station = 'KITE' AND valid_to IS NULL;
INSERT INTO freqs (station, freq, valid_from, valid_to)
VALUES ('KITE', 126.0, '2026-03-20', NULL);
COMMIT;
```

## Restored

Kite switches channels on March 20. January's logs still point to 121.5.
