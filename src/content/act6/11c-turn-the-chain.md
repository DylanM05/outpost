---
id: turn-the-chain
title: Turn the chain
system: Survey backlog
symbol: instrument
scene: work
skills: linear-structures, complexity
---

## Briefing

Third request: a drone flew out from the hut, dropping beacons along the way. Each beacon knows one thing, which beacon comes next on the way out. The fog is in and the drone has to come home. It needs every beacon to point the other way.

## Objective

Each beacon is a `Beacon` object with a `name` and a `next`. `next` is the following beacon, or `None` for the last one. Write `turn_chain(first)`. It takes the beacon nearest the hut and changes the beacons so that the same chain runs in the opposite direction. Return the beacon that now comes first, the one farthest out. If `first` is `None`, return `None`.

```python
# Before: Hut -> Gate -> Peak -> None
# After:  Peak -> Gate -> Hut -> None
```

- Use the beacons that are already there. Change where they point. Don't create new beacons or change any names.
- A long route has 1,500 beacons. Your function may read `next` at most three times per beacon, so 4,500 times on a route that long.
- Python stops a function that calls itself about 1,000 deep, and the longest route is longer than that.

`Beacon` is supplied.

## Concept

The simple answer finds the last beacon, moves it to the front, then finds the new last beacon, and so on. To reach the last beacon you walk the whole chain. Doing that 1,500 times takes over a million reads.

Three reads per beacon means you can walk the chain once, or perhaps twice. So the work has to happen as you pass.

When a problem is about things that point to each other, draw it. Put three boxes on paper with arrows between them. Then change one arrow at a time and check after each change that you can still reach every box. If a box has no arrow to it and no variable holding it, it's lost.

## Hints

1. Draw `Hut -> Gate -> Peak`. Point `Gate` back at `Hut`. How will you find `Peak` now? What should you have written down first?
2. Walk the chain once with two variables: the beacon you're standing on, and the one you just left. Before you change `next`, keep a note of where it pointed.
3. Start with `behind = None` and `here = first`. While `here` isn't `None`: `ahead = here.next`, then `here.next = behind`, then `behind = here`, then `here = ahead`. At the end, return `behind`.

## Provided

```python
class Beacon:
    def __init__(self, name, next_beacon=None):
        self.name = name
        self.next = next_beacon
```

## Starter: guided

```python
def turn_chain(first):
    # The answers are right. How far does it walk to move one beacon?
    new_first = None
    new_last = None
    while first is not None:
        before = None
        last = first
        step = last.next
        while step is not None:
            before = last
            last = step
            step = last.next
        if before is None:
            first = None
        else:
            before.next = None
        if new_last is None:
            new_first = last
        else:
            new_last.next = last
        new_last = last
    return new_first
```

## Starter: standard

```python
def turn_chain(first):
    return first
```

## Starter: challenge

```python
```

## Checks

```python
class _Counted(get("Beacon")):
    # Counts how often anyone reads .next.
    reads = 0

    @property
    def next(self):
        _Counted.reads += 1
        return self._next

    @next.setter
    def next(self, beacon):
        self._next = beacon

def _route(names):
    beacons = [_Counted(name) for name in names]
    for here, ahead in zip(beacons, beacons[1:]):
        here.next = ahead
    return beacons

def _walk(first, limit):
    # Stops a little past the limit, in case the chain now goes in a circle.
    found = []
    while first is not None and len(found) <= limit:
        found.append(first)
        first = first.next
    return found

def _turned(names):
    beacons = _route(names)
    new_first = get("turn_chain")(beacons[0] if beacons else None)
    return [beacon.name for beacon in _walk(new_first, len(names))]

def _same_beacons():
    beacons = _route(["Hut", "Gate", "Peak"])
    found = _walk(get("turn_chain")(beacons[0]), 3)
    return len(found) == 3 and all(a is b for a, b in zip(found, reversed(beacons)))

def _within(label, count):
    beacons = _route([f"B{i}" for i in range(count)])
    _Counted.reads = 0
    outcome = safe(lambda: get("turn_chain")(beacons[0]))
    reads = _Counted.reads
    right = outcome.error is None and all(
        a is b for a, b in zip(_walk(outcome.value, count), reversed(beacons))) and len(_walk(outcome.value, count)) == count
    passed = check(label, lambda: right and reads <= 3 * count,
                   outcome.error or (f"Right answer, but it read next {reads:,} times. The limit for {count:,} beacons is {3 * count:,}."
                                     if right else "The chain doesn't come back in the opposite order."))
    emit("work", label=label, size=count, looks=reads, budget=3 * count, unit="reads of next", passed=passed, error=outcome.error)

expect("three beacons turn round", lambda: _turned(["Hut", "Gate", "Peak"]), ["Peak", "Gate", "Hut"])
check("the same beacons, pointing the other way", _same_beacons, "Change each beacon's next. Leave the names alone and don't make new beacons.")
_within("turn_chain(200 beacons)", 200)
```

## Hidden checks

```python
expect("no beacons", lambda: get("turn_chain")(None), None)
expect("one beacon", lambda: _turned(["Hut"]), ["Hut"])
expect("two beacons", lambda: _turned(["Hut", "Gate"]), ["Gate", "Hut"])
expect("beacons that share a name", lambda: _turned(["A", "B", "B", "C"]), ["C", "B", "B", "A"])
_within("turn_chain(1,500 beacons)", 1500)
```

## Solution

```python
def turn_chain(first):
    behind = None
    here = first
    while here is not None:
        ahead = here.next
        here.next = behind
        behind = here
        here = ahead
    return behind
```

## Restored

One by one the beacons swing round, and the drone follows them out of the fog. You've just **reversed a linked list**, one of the most common questions in a first interview.

## Explain

Someone collects all the beacons in a Python list first, then relinks them from the end. It's also one pass or two. What does the version with two variables do better?

Model answer: Both take time in step with the number of beacons, O(n). The list version also needs room for every beacon at once, which is O(n) extra memory. The version with two variables holds two or three beacons however long the chain is, which is O(1) extra memory.

1. It takes far fewer steps on a long chain.
   Why not: Both versions visit each beacon once or twice, so their steps grow at the same rate.
2. (correct) It needs the same small amount of extra memory however long the chain is.
3. It's the only version that gives the right order.
   Why not: Relinking from a list also gives the right order. It just stores more along the way.
4. It leaves the original chain as it was.
   Why not: Both versions change where the beacons point, so the old direction is gone.
