---
id: repair-the-route
title: Check the flight plan
system: Route practice
symbol: controller
scene: grid
skills: graphs, lists
---

## Briefing

The pilot has a list of stops in flight order. A route can look short enough for the battery even when a crevasse cuts off the last stop. Check the whole itinerary before takeoff.

## Objective

Write `flight_length(grid, stops)`. The first stop is the takeoff square. Visit the remaining `(row, column)` stops in order. Return the sum of the shortest distances between consecutive stops, or `-1` if any leg is unreachable. Zero or one stop costs zero moves.

The supplied `route_length(grid, start, goal)` finds the shortest distance for **one** leg and returns `-1` if blocked.

```python
flight_length(["S.."], [(0, 0), (0, 2), (0, 1)])  # 2 + 1 = 3
flight_length(["S.#."], [(0, 0), (0, 1), (0, 3)])  # -1
```

## Concept

Each landing becomes the next takeoff. A failed leg invalidates the entire plan. Adding its return value to the running total would make the flight look shorter.

## Hints

1. Start at index 1 so each stop has a predecessor.
2. Pass the previous and current stops to `route_length`.
3. Check for `-1` before adding a distance to the total.

## Provided

```python
from collections import deque

STEPS = [(-1, 0), (1, 0), (0, -1), (0, 1)]


def route_length(grid, start, goal):
    distance = {start: 0}
    queue = deque([start])
    while queue:
        r, c = queue.popleft()
        if (r, c) == goal:
            return distance[(r, c)]
        for dr, dc in STEPS:
            nr = r + dr
            nc = c + dc
            if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]):
                if grid[nr][nc] != "#" and (nr, nc) not in distance:
                    distance[(nr, nc)] = distance[(r, c)] + 1
                    queue.append((nr, nc))
    return -1
```

## Starter: guided

```diff
-        if distance == -1:
+        # Which return value means this leg is impossible?
+        if distance < -1:
```

## Starter: standard

```python
def flight_length(grid, stops):
    total = 0
    for i in range(1, len(stops)):
        # Measure the next leg and handle a failed flight.
        # pass does nothing. Replace it with your code.
        pass
    return total
```

## Starter: challenge

```python

```

## Checks

```python
route = tracked_grid(["S.."])
expect_grid("each leg starts at the previous stop", lambda: get("flight_length")(route, [(0, 0), (0, 2), (0, 1)]), 3, route)
blocked = tracked_grid(["S.#."])
expect_grid("a blocked second leg cancels the flight", lambda: get("flight_length")(blocked, [(0, 0), (0, 1), (0, 3)]), -1, blocked)
pad = tracked_grid(["S"])
expect_grid("no takeoff needed", lambda: get("flight_length")(pad, [(0, 0)]), 0, pad)
```

## Hidden checks

```python
expect("empty itinerary", lambda: get("flight_length")(["S"], []), 0)
expect("detour and return", lambda: get("flight_length")(["S#.", "..."], [(0, 0), (0, 2), (0, 2), (0, 0)]), 8)
expect("stop after the first failed leg", lambda: get("flight_length")(["S#.."], [(0, 0), (0, 2), (0, 3)]), -1)
```

## Solution

```python
def flight_length(grid, stops):
    total = 0
    for i in range(1, len(stops)):
        distance = route_length(grid, stops[i - 1], stops[i])
        if distance == -1:
            return -1
        total += distance
    return total
```

## Restored

The pilot can check a whole flight. Next, the survey core will have to find the stops on the map itself.

## Explain

What would `flight_length(["S.#."], [(0, 0), (0, 1), (0, 3)])` return if the loop added every leg's distance without checking for `-1`?

Model answer: It would return `0`. The first leg adds `1` and the blocked leg adds `-1`, so the impossible flight looks free. `-1` is a signal that no path exists. It isn't a distance, so it has to stop the plan before it reaches the total.

1. A `TypeError`, because `-1` can't be added to a distance.
   Why not: `-1` is an ordinary integer, so Python adds it without complaint. That is why the bug is easy to miss.
2. (correct) `0`, so a blocked flight looks like it costs nothing.
3. `-1`, because one negative leg makes the whole total negative.
   Why not: The first leg already added `1`, so adding `-1` brings the total back up to `0`.
4. `2`, because `route_length` walks around the crevasse.
   Why not: The search never steps onto `#`, and this row has no way around it, so the leg returns `-1`.
