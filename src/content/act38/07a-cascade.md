---
id: c-cascade
kind: code
language: c
title: Isolate the cascade
system: Cascade isolation
symbol: controller
scene: tests
skills: c-control, c-arrays, c-records, c-bits
assessment: true
---

## Briefing

The incoming train is drawing power from several lines at once. Isolate each overloaded live line, preserve the service notes and send the crew a count of new trips. The same scan runs again every second.

## Objective

Keep the provided flags and `Line` definition. Implement both functions.

1. `int isolate(Line *line)` returns 0 without changing anything for a null pointer, a line without ONLINE set, or a reading below its limit. Otherwise clear ONLINE, set TRIP, preserve every other bit and return 1. Do this even if the live line already had a TRIP flag. Keep both numeric fields intact.
2. `int scan(Line lines[], int count)` applies the same rule to the first `count` lines in place. Return the number isolated during this call. A null array or a nonpositive count gives 0. Repeating a scan on unchanged data must return 0.

For instance, a line with 8 amps, limit 8 and flags ONLINE | SERVICE becomes TRIP | SERVICE. A reading of 7 on that line would stay online.

## Concept

A flag word can carry multiple independent facts. Test the bit you need and preserve every unrelated bit while updating it. The array holds actual records. Passing the address of an element lets one function update that element and tell the caller whether to count a change.

## Hints

1. Reject a missing pointer before accessing any fields.
2. Test the ONLINE bit even when other bits are set.
3. Each successful isolation contributes one to the scan total.

## Starter

```c
enum { ONLINE = 1u, TRIP = 2u, SERVICE = 4u };

typedef struct {
    int amps;
    int limit;
    unsigned flags;
} Line;

int isolate(Line *line) {
    return 0;
}

int scan(Line lines[], int count) {
    return 0;
}
```

## Checks

```c
Line edge = {8, 8, ONLINE | SERVICE};
check("Isolate at the limit", isolate(&edge) == 1 && edge.flags == (TRIP | SERVICE), "Clear ONLINE, keep SERVICE and set TRIP.");
Line idle = {14, 10, SERVICE};
check("Leave offline lines alone", isolate(&idle) == 0 && idle.flags == SERVICE, "Only isolate live lines.");
Line yard[] = {{3, 8, ONLINE}, {9, 8, ONLINE}, {5, 4, ONLINE | SERVICE}, {10, 2, ONLINE}};
expect_int("Count both overloads", scan(yard, 3), 2);
check("Only the first three lines", yard[0].flags == ONLINE && yard[1].flags == TRIP && yard[2].flags == (TRIP | SERVICE) && yard[3].flags == ONLINE, "Change only the two overloaded lines in range.");
expect_int("The next scan is quiet", scan(yard, 3), 0);
```

## Hidden checks

```c
Line a = {7, 4, ONLINE | TRIP | 128u};
check("Keep unknown bits and readings", isolate(&a) == 1 && a.flags == (128u | TRIP) && a.amps == 7 && a.limit == 4, "Preserve metadata on a live line with an earlier trip.");
Line b[] = {{4, 1, ONLINE}, {1, 4, ONLINE | TRIP}, {10, 8, TRIP}};
check("Missing inputs", isolate(NULL) == 0 && scan(NULL, 2) == 0, "Handle missing records.");
check("Empty range", scan(b, -1) == 0 && scan(b, 0) == 0 && b[0].flags == ONLINE, "Do not change anything.");
check("Mixed panel", scan(b, 3) == 1 && b[0].flags == TRIP && b[1].flags == (ONLINE | TRIP) && b[2].flags == TRIP, "Count only the new trip.");
check("Keep measurements", b[0].amps == 4 && b[0].limit == 1 && b[1].amps == 1 && b[1].limit == 4, "Readings survive isolation.");
```

## Solution

```c
enum { ONLINE = 1u, TRIP = 2u, SERVICE = 4u };

typedef struct {
    int amps;
    int limit;
    unsigned flags;
} Line;

int isolate(Line *line) {
    if (!line || !(line->flags & ONLINE) || line->amps < line->limit) return 0;
    line->flags = (line->flags & ~ONLINE) | TRIP;
    return 1;
}

int scan(Line lines[], int count) {
    if (!lines) return 0;
    int trips = 0;
    for (int i = 0; i < count; i++) {
        trips += isolate(&lines[i]);
    }
    return trips;
}
```

## Restored

The train rolls in under power. Two breakers click open, the service markers hold and the next scan returns zero.

## Explain

A line is exactly at its limit. After the first scan trips it, why does a second scan count no new trip?

Model answer: The first scan clears ONLINE. The reading still meets the limit, but only a live line can trip again.

1. (correct) The first scan took the line offline.
2. The first scan reduced the stored current.
   Why not: Isolation keeps both numeric fields intact.
3. A line with TRIP set can never trip again.
   Why not: A line brought back online can trip even if it still carries the earlier flag.
