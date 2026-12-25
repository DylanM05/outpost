---
id: sql-upsert-on-conflict
kind: code
language: sql
title: Insert or update telemetry with INSERT ... ON CONFLICT DO UPDATE
system: Mutation gate
symbol: equipment
scene: tests
skills: sql-schema-dml
---

## Briefing

Packets from field sensors sometimes arrive out of order. When ingesting rows from `incoming_telemetry` into `telemetry`, a new `sensor_id` should be inserted with `sample_count = 1`, while an existing `sensor_id` should update its `reading`, `ts`, and increment `sample_count = telemetry.sample_count + 1` **only if** the incoming timestamp is at least as recent (`excluded.ts >= telemetry.ts`).

## Objective

Write an upsert script that:
1. Inserts all rows from `incoming_telemetry (sensor_id, reading, ts)` into `telemetry (sensor_id, reading, ts, sample_count)` (with initial `sample_count = 1`, using `WHERE true` before `ON CONFLICT`).
2. `ON CONFLICT(sensor_id) DO UPDATE SET`:
   - `reading = excluded.reading`
   - `ts = excluded.ts`
   - `sample_count = telemetry.sample_count + 1`
   - guarded by `WHERE excluded.ts >= telemetry.ts` so stale packets are ignored!
3. Ends with `SELECT sensor_id, reading, ts, sample_count FROM telemetry ORDER BY sensor_id ASC;`.

## Concept

- In SQLite, `INSERT INTO target (cols...) SELECT ..., 1 FROM source WHERE true ON CONFLICT(key_col) DO UPDATE SET ... WHERE ...` performs an atomic **upsert** (note that `WHERE true` on the `SELECT` disambiguates the parser before `ON CONFLICT`).
- Inside `DO UPDATE`, the special table qualifier `excluded.<col>` refers to the row that was proposed for insertion, while `telemetry.<col>` refers to the existing row already in the table.
- Adding `WHERE excluded.ts >= telemetry.ts` to `DO UPDATE` turns a conflicting row with an older timestamp into a safe no-op!
- This script is not idempotent. Loading the same batch twice adds to `sample_count` twice, because an equal timestamp is accepted. To make retries safe, record which batches or messages you have already processed.

## Hints

1. Write the plain `INSERT ... SELECT` first. What should `sample_count` be for a sensor nobody has seen before?
2. In `DO UPDATE SET`, update `reading = excluded.reading, ts = excluded.ts, sample_count = telemetry.sample_count + 1 WHERE excluded.ts >= telemetry.ts`.
3. Finish with `SELECT sensor_id, reading, ts, sample_count FROM telemetry ORDER BY sensor_id ASC;`.

## Setup

```sql
CREATE TABLE telemetry (
  sensor_id TEXT PRIMARY KEY,
  reading INTEGER NOT NULL,
  ts INTEGER NOT NULL,
  sample_count INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE incoming_telemetry (
  batch_seq INTEGER PRIMARY KEY,
  sensor_id TEXT NOT NULL,
  reading INTEGER NOT NULL,
  ts INTEGER NOT NULL
);

INSERT INTO telemetry (sensor_id, reading, ts, sample_count) VALUES
  ('SN-01', 400, 100, 2),
  ('SN-02', 550, 200, 4);

INSERT INTO incoming_telemetry (batch_seq, sensor_id, reading, ts) VALUES
  (1, 'SN-01', 425, 150),
  (2, 'SN-02', 999, 120),
  (3, 'SN-03', 310, 180);
```

## Starter: guided

```diff
-  sample_count = telemetry.sample_count + 1
+  -- How should an accepted update affect the sample count?
+  sample_count = telemetry.sample_count
```

## Starter: standard

```sql
SELECT sensor_id, reading, ts, sample_count
FROM telemetry;
```

## Starter: challenge

```sql
```

## Checks

```python
expect(
    "projects sensor_id, reading, ts, sample_count",
    lambda: columns,
    ["sensor_id", "reading", "ts", "sample_count"],
)

expect(
    "updates SN-01 (newer ts), ignores stale packet for SN-02 (older ts), and inserts SN-03",
    lambda: rows,
    [
        ["SN-01", 425, 150, 3],
        ["SN-02", 550, 200, 4],
        ["SN-03", 310, 180, 1],
    ],
)

check(
    "uses ON CONFLICT upsert syntax",
    lambda: sql_uses("CONFLICT"),
    "Use INSERT ... ON CONFLICT(sensor_id) DO UPDATE.",
)
```

## Hidden checks

```python
def _test_second_batch():
    conn.execute("DELETE FROM incoming_telemetry")
    conn.execute(
        """
        INSERT INTO incoming_telemetry (batch_seq, sensor_id, reading, ts) VALUES
          (4, 'SN-02', 575, 200),
          (5, 'SN-03', 100, 179)
        """
    )
    return run_user_sql()

expect(
    "accepts equal-timestamp update (excluded.ts == telemetry.ts) on SN-02 and rejects ts 179 on SN-03",
    _test_second_batch,
    [
        ["SN-01", 425, 150, 3],
        ["SN-02", 575, 200, 5],
        ["SN-03", 310, 180, 1],
    ],
)

def _test_sorted_report():
    conn.execute("DELETE FROM incoming_telemetry")
    conn.execute("INSERT INTO incoming_telemetry (batch_seq, sensor_id, reading, ts) VALUES (6, 'SN-00', 50, 10)")
    return [row[0] for row in run_user_sql()]

expect("sorts a newly inserted sensor into place", _test_sorted_report, ["SN-00", "SN-01", "SN-02", "SN-03"])
```

## Solution

```sql
INSERT INTO telemetry (sensor_id, reading, ts, sample_count)
SELECT sensor_id, reading, ts, 1
FROM incoming_telemetry
WHERE true
ON CONFLICT(sensor_id) DO UPDATE SET
  reading = excluded.reading,
  ts = excluded.ts,
  sample_count = telemetry.sample_count + 1
WHERE excluded.ts >= telemetry.ts;

SELECT
  sensor_id,
  reading,
  ts,
  sample_count
FROM telemetry
ORDER BY sensor_id ASC;
```

## Restored

Mutation gate upsert pipeline online — fresh telemetry packets update readings and counters atomically while out-of-order stale packets are discarded.
