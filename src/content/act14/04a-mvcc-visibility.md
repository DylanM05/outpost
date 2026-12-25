---
id: mvcc-visibility
kind: predict
title: MVCC snapshot visibility
system: Snapshot lock
symbol: controller
scene: console
skills: storage-engines, reading-code
---

## Briefing

How does PostgreSQL let a long reporting query read a consistent database snapshot while hundreds of writers keep updating rows at the same time — **without readers blocking writers or writers blocking readers**?

**MVCC (Multi-Version Concurrency Control)** keeps multiple timestamped versions of every key (`[(commit_ts, value), ...]`), and every transaction reads only the newest version committed **at or before** its own `snapshot_ts`!

## Objective

Trace the two overlapping transactions below and predict **every line it prints**.

## Concept

A transaction keeps the `snapshot_ts` it started with. A commit adds a version and leaves the old ones in place. To read a key, ignore every version newer than your snapshot and take the newest one left.

## Hints

1. For each call, list the versions whose `ts` is at most `snapshot_ts`.
2. `T2` adds a version. Does `t1_snap` change?
3. `T3` reads at `2`. The comparison is `<=`, so a version committed at exactly `2` counts.

## Program

```python
versions = {"fuel": [(1, 100)]}


def read_at(key, snapshot_ts):
    visible = [val for ts, val in versions.get(key, []) if ts <= snapshot_ts]
    return visible[-1] if visible else None


t1_snap = 1
print("T1 before T2:", read_at("fuel", t1_snap))

# T2 commits a new version at timestamp 2
versions["fuel"].append((2, 75))

print("T1 after T2:", read_at("fuel", t1_snap))
print("T3 at ts=2:", read_at("fuel", 2))
```

## Output

```text
T1 before T2: 100
T1 after T2: 100
T3 at ts=2: 75
```

## Restored

Readers see frozen point-in-time snapshots without ever locking out concurrent writers.
