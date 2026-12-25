---
id: screen-the-storm-call
title: The storm call
system: Screening room
symbol: equipment
scene: work
skills: interviewing, complexity
---

## Briefing

A storm call starts at one station. Each station passes it on as soon as it hears it, over every link it has. The valley wants to know how long it takes until everyone has heard.

## Objective

Write `all_heard(stations, links, source)`.

- `stations` is a list of names. Every name is different.
- `links` is a list of `(a, b, minutes)`. The call takes `minutes` to travel between `a` and `b`, in either direction. `minutes` is a whole number, at least 1.
- `source` is the station where the call starts, at minute 0.

A station hears the call when it **first** arrives, by whichever way is quickest. Return the minute at which the last station hears it. If some station never hears it, return `None`.

```python
all_heard(["Hut", "Mast", "Pier"], [("Hut", "Pier", 9), ("Hut", "Mast", 2), ("Mast", "Pier", 3)], "Hut")
# 5. The call reaches Mast at 2 and Pier at 5, before the slow direct link gets there at 9.
```

One test has 300 stations and 598 links. It counts how many items your code reads from `links`, and allows 1,800.

## Concept

Before you choose a method, describe the problem without its story. What are the things? What connects them? What are you adding up, and what do you want the smallest or largest of? Then ask which problem you've solved before has the same shape.

Check your idea against the example. A method that counts steps and a method that counts minutes can disagree, and the example here is built to show it.

## Hints

1. Draw the example with an arrow for each way the call can travel. In what order do the stations hear it?
2. Searching all of `links` again for every station is slow. Go through it once, and arrange it so you can ask "who can this station reach?" directly.
3. Keep the arrivals still to come, and always handle the earliest one next, with `heapq`. The first time you handle a station is when it hears the call. Skip it if it comes up again. At the end, compare how many heard with how many there are.

## Starter: guided

```diff
-    if len(heard) < len(stations):
+    # What if a station has no link to the rest?
+    if not heard:
```

## Starter: standard

```python
def all_heard(stations, links, source):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
expect("The quick way round beats the direct link",
       lambda: get("all_heard")(["Hut", "Mast", "Pier"], [("Hut", "Pier", 9), ("Hut", "Mast", 2), ("Mast", "Pier", 3)], "Hut"), 5)
expect("A station nobody can reach", lambda: get("all_heard")(["Hut", "Mast", "Cave"], [("Hut", "Mast", 2)], "Hut"), None)
expect("Links work both ways", lambda: get("all_heard")(["Hut", "Mast", "Pier"], [("Pier", "Mast", 4), ("Mast", "Hut", 1)], "Hut"), 5)

# A line of stations with slow shortcuts, listed from the far end.
_names = [f"S{i}" for i in range(300)]
_plain = [(f"S{i}", f"S{i + 1}", 1) for i in range(299)] + [(f"S{i}", f"S{i + 2}", 5) for i in range(298)] + [("S0", "S299", 900)]
_links = tracked(_plain[::-1])
expect_within("300 stations", lambda: get("all_heard")(_names, _links, "S0"), 299, _links, 1800,
              "How many times does your code go through the whole list of links?")
```

## Hidden checks

```python
expect("One station has already heard", lambda: get("all_heard")(["Hut"], [], "Hut"), 0)
expect("Start in the middle", lambda: get("all_heard")(["A", "B", "C", "D"], [("A", "B", 7), ("B", "C", 1), ("C", "D", 2)], "B"), 7)
expect("Two links between the same stations", lambda: get("all_heard")(["A", "B"], [("A", "B", 8), ("B", "A", 3)], "A"), 3)
expect("A quicker call arrives after a slow one was found",
       lambda: get("all_heard")(["A", "B", "C", "D"], [("A", "D", 10), ("A", "B", 1), ("B", "C", 1), ("C", "D", 1)], "A"), 3)
expect("Two groups that never meet", lambda: get("all_heard")(["A", "B", "C", "D"], [("A", "B", 1), ("C", "D", 1)], "A"), None)
```

## Solution

```python
import heapq


def all_heard(stations, links, source):
    nearby = {name: [] for name in stations}
    for a, b, minutes in links:
        nearby[a].append((b, minutes))
        nearby[b].append((a, minutes))
    heard = {}
    arrivals = [(0, source)]
    while arrivals:
        minute, name = heapq.heappop(arrivals)
        if name in heard:
            continue
        heard[name] = minute
        for other, minutes in nearby[name]:
            if other not in heard:
                heapq.heappush(arrivals, (minute + minutes, other))
    if len(heard) < len(stations):
        return None
    return max(heard.values())
```

## Restored

The valley knows how much warning its furthest station gets. Under the storm was a problem you'd met before.

## Explain

Why isn't it enough to count the links between the source and each station?

Model answer: Links take different times. A direct link can take longer than several quick ones, so the way with the fewest links isn't always the first to arrive.

1. (correct) A way with more links can still take fewer minutes.
2. Counting links needs more memory than adding up minutes.
   Why not: Both need about one value per station. The trouble is that the count answers a different question.
3. The links work in both directions.
   Why not: A search by number of links can handle two-way links. It still ignores the minutes.
