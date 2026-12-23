---
id: wal-crash-trace
kind: predict
title: Crash recovery from a write-ahead log
system: Journal desk
symbol: instrument
scene: console
skills: storage-engines, reading-code
---

## Briefing

Power just cut out in the middle of two database transactions. Fortunately, before touching any table in memory, the database appended every operation to its **Write-Ahead Log (WAL)**. During recovery, only transactions with a `COMMIT` record are applied — half-written transactions vanish cleanly!

## Objective

Trace the WAL replay below and predict **every line it prints**.

## Concept

**Atomicity** ("all or nothing") comes straight from the WAL:
- A transaction with a `COMMIT` record is replayed in full.
- A transaction that ended with `ABORT` is discarded.
- A transaction with neither was cut off by the crash, so it is discarded too.

The first pass finds which transactions committed. The second applies only their writes.

## Hints

1. Look for which transaction IDs appear in a `("COMMIT", tx)` record.
2. For each `PUT`, check whether its transaction ID is in `committed` before you write it down.
3. `sorted(committed)` prints a list. `sorted(db.items())` prints a list of `(key, value)` tuples.

## Program

```python
wal = [
    ("BEGIN", 1),
    ("PUT", 1, "a", 10),
    ("BEGIN", 2),
    ("PUT", 2, "a", 999),
    ("PUT", 1, "b", 20),
    ("COMMIT", 1),
    ("BEGIN", 3),
    ("PUT", 3, "c", 5),
    ("ABORT", 3),
]

committed = {rec[1] for rec in wal if rec[0] == "COMMIT"}
db = {}
for rec in wal:
    if rec[0] == "PUT" and rec[1] in committed:
        db[rec[2]] = rec[3]

print(sorted(committed))
print(sorted(db.items()))
```

## Output

```text
[1]
[('a', 10), ('b', 20)]
```

## Restored

Even after a mid-write power cut, WAL replay brings back committed transactions intact and erases partial writes cleanly.
