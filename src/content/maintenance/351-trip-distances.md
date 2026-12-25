---
id: maintenance-trip-distances
title: Price every trip
system: Survey desk
symbol: controller
scene: tests
skills: complexity
reviewSkill: complexity
prerequisite: biggest-climb
---

## Briefing

The trail is split into short legs, and the survey desk gets hundreds of questions about the distance between two posts. Adding up the legs again for each one takes all morning.

## Objective

Write `trip_distances(legs, trips)`. `legs` is a list of leg lengths. Leg `0` joins post 0 to post 1, leg `1` joins post 1 to post 2, and so on. Each trip is a tuple `(start, stop)` of post numbers, with `start` never after `stop`. Return a list with the distance of each trip, in order. A trip that starts and stops at the same post is `0`.

```python
trip_distances([5, 2, 4], [(0, 2), (1, 3), (2, 2)])  # [7, 6, 0]
```

Your code may read each leg at most twice in total, however many trips there are. The hidden test has 1,000 legs and 500 trips, and allows 2,000 reads.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The same legs are added again and again. What could you work out once that helps with every trip?
2. Find the distance from post 0 to every post first. That takes one pass with a running total.
3. Start with `totals = [0]` and append each running total. A trip is then `totals[stop] - totals[start]`.

## Starter

```python
```

## Checks

```python
HINT = "Read the legs once to work out the distance from post 0 to every post."
expect("Three trips", lambda: get("trip_distances")([5, 2, 4], [(0, 2), (1, 3), (2, 2)]), [7, 6, 0])
short = tracked([3, 1, 4, 1, 5])
expect_within("5 legs, 5 trips", lambda: get("trip_distances")(short, [(0, 5), (0, 5), (1, 5), (0, 4), (2, 3)]), [14, 14, 11, 9, 4], short, 10, HINT)
```

## Hidden checks

```python
plain = [1 + (i * 17) % 23 for i in range(1000)]
trips = [(i, 1000 - i) for i in range(500)]
expected = [sum(plain[start:stop]) for start, stop in trips]
trail = tracked(plain)
expect_within("1,000 legs, 500 trips", lambda: get("trip_distances")(trail, trips), expected, trail, 2000, HINT)
expect("No trips", lambda: get("trip_distances")([5, 2], []), [])
expect("No legs", lambda: get("trip_distances")([], [(0, 0)]), [0])
```

## Solution

```python
def trip_distances(legs, trips):
    totals = [0]
    total = 0
    for leg in legs:
        total += leg
        totals.append(total)
    distances = []
    for trip in trips:
        distances.append(totals[trip[1]] - totals[trip[0]])
    return distances
```

## Restored

The desk walks the trail once on paper, then answers each question with one subtraction.
