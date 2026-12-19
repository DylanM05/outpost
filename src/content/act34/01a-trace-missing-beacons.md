---
id: sql-trace-missing-beacons
kind: predict
language: sql
title: Find the beacons nobody heard
system: Intake desk
symbol: instrument
scene: console
skills: sql-data-cleaning, reading-code
---

## Briefing

The night crew logs every sighting against a beacon. One sighting came in without a beacon number. Since then, the "silent beacons" report has shown zero, and two beacons haven't been heard in a week.

## Objective

Track how a missing beacon ID affects `NOT IN` and `NOT EXISTS`. Predict both query results exactly, including headers.

## Concept

SQL compares with three values: true, false and unknown. `x NOT IN (1, NULL)` means `x <> 1 AND x <> NULL`. Any comparison with `NULL` is unknown, so the whole condition can never be true and the row is dropped.

`NOT EXISTS` asks a different question: does any matching row exist? A `NULL` beacon number matches nothing, so it can't hide a beacon.

## Hints

1. List the values the subquery returns, including the empty one.
2. For Gull, check `3 <> 1`, `3 <> 2` and `3 <> NULL` in turn.
3. The second query compares one sighting at a time.

## Setup

```sql
CREATE TABLE beacons (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE sightings (id INTEGER PRIMARY KEY, beacon_id INTEGER);

INSERT INTO beacons VALUES (1, 'Osprey'), (2, 'Kite'), (3, 'Gull'), (4, 'Heron');
INSERT INTO sightings (beacon_id) VALUES (1), (2), (1), (NULL);
```

## Program

```sql
SELECT COUNT(*) AS silent
FROM beacons
WHERE id NOT IN (SELECT beacon_id FROM sightings);

SELECT name
FROM beacons AS b
WHERE NOT EXISTS (SELECT 1 FROM sightings AS s WHERE s.beacon_id = b.id)
ORDER BY name;
```

## Output

```text
silent
0
name
Gull
Heron
```

## Restored

The report now uses `NOT EXISTS`. Gull and Heron go on tomorrow's repair list.
