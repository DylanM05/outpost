---
id: screen-the-flow-meter
title: The flow meter
system: Screening room
symbol: equipment
scene: work
skills: interviewing, complexity
---

## Briefing

The pump house wants a meter that always knows how much water went through lately. Readings arrive all night, and somebody checks the total after nearly every one.

## Objective

Write a class `FlowMeter`.

- `FlowMeter(window)` makes a meter that looks back over `window` minutes, a whole number of at least 1.
- `record(minute, litres)` adds a reading. Both are whole numbers. Minutes never go backwards, but two readings can share a minute.
- `total()` returns the litres recorded in the last `window` minutes, counted back from the latest reading. A reading is too old when its minute is `latest - window` or earlier. With no readings, the total is `0`.

```python
meter = FlowMeter(10)
meter.record(0, 5)
meter.record(4, 2)
meter.total()       # 7
meter.record(10, 1)
meter.total()       # 3, because minute 0 is now too old
```

Each meter keeps its own readings. One test records 2,000 readings and asks for the total after each. It counts the additions, subtractions and comparisons your code makes with the readings, and allows 60,000 in total.

## Concept

With a class, decide what each object needs to remember before you write a method. Then ask what each method can assume, and what it must leave true for the next one.

If a method is called often, look at what changes between two calls. Usually it's little. Can you update the last answer instead of working it out again?

## Hints

1. Between one reading and the next, which readings join the total and which leave it?
2. Readings leave in the order they came. Keep the ones that still count, and keep their total up to date as they join and leave.
3. In `record`, add the reading to the back of a `collections.deque` and to the total. While the front one's minute is `minute - window` or earlier, take it off with `popleft()` and subtract its litres. Then `total` only has to return a number.

## Starter: guided

```diff
-        while self._recent[0][0] <= minute - self._window:
+        # With a window of 10, does minute 0 still count at minute 10?
+        while self._recent[0][0] < minute - self._window:
```

## Starter: standard

```python
class FlowMeter:
    def __init__(self, window):
        pass

    def record(self, minute, litres):
        pass

    def total(self):
        pass
```

## Starter: challenge

```python
```

## Checks

```python
_work = [0, 0]


def _count():
    # Stop hopeless attempts early, so they fail on the budget and not the clock.
    _work[0] += 1
    if _work[1] and _work[0] > _work[1] * 10:
        raise RuntimeError("far over budget")


class _Counted(int):
    """A whole number that counts the sums and comparisons it takes part in."""
    __hash__ = int.__hash__


def _counting(name, wrap):
    plain = getattr(int, name)

    def method(self, other):
        _count()
        found = plain(self, other)
        return _Counted(found) if wrap and found is not NotImplemented else found

    return method


for _name in ("__add__", "__radd__", "__sub__", "__rsub__"):
    setattr(_Counted, _name, _counting(_name, True))
for _name in ("__lt__", "__le__", "__gt__", "__ge__"):
    setattr(_Counted, _name, _counting(_name, False))


def _follow(window, readings):
    meter = get("FlowMeter")(window)
    totals = []
    for minute, litres in readings:
        meter.record(minute, litres)
        totals.append(meter.total())
    return totals


def _budget(label, window, readings, budget):
    expected = [sum(l for m, l in readings[max(0, i - window):i + 1] if m > readings[i][0] - window) for i in range(len(readings))]
    counted = [(_Counted(m), _Counted(l)) for m, l in readings]
    _work[:] = [0, budget]
    outcome = safe(lambda: _follow(window, counted))
    done = _work[0]
    _work[1] = 0
    if done > budget * 10:
        emit("work", label=label, size=len(readings), looks=done, budget=budget, unit="sums and comparisons", passed=False, error=None)
        check(label, lambda: False, f"Stopped after {done:,} sums and comparisons. The budget is {budget:,}. What does your code work out again each time?")
        return
    if outcome.error is None and outcome.value == expected:
        emit("work", label=label, size=len(readings), looks=done, budget=budget, unit="sums and comparisons", passed=done <= budget, error=None)
        check(label, lambda: done <= budget, f"Right totals, but it took {done:,} sums and comparisons. The budget is {budget:,}. What does your code work out again each time?")
    else:
        expect(label, lambda: _follow(window, readings), expected)


expect("Readings add up", lambda: _follow(10, [(0, 5), (4, 2)]), [5, 7])
expect("A reading exactly one window old is too old", lambda: _follow(10, [(0, 5), (4, 2), (10, 1)]), [5, 7, 3])
expect("A new meter shows 0", lambda: get("FlowMeter")(10).total(), 0)
_budget("2,000 readings", 601, [(2 * i, i * 7 % 13) for i in range(2000)], 60_000)
```

## Hidden checks

```python
expect("Two readings in the same minute both count", lambda: _follow(3, [(1, 4), (1, 6), (3, 1), (4, 2)]), [4, 10, 11, 3])
expect("A long gap clears several readings at once", lambda: _follow(5, [(0, 1), (1, 2), (2, 3), (50, 4)]), [1, 3, 6, 4])
expect("A window of one minute", lambda: _follow(1, [(0, 3), (0, 4), (1, 5)]), [3, 7, 5])


def _apart():
    one, two = get("FlowMeter")(10), get("FlowMeter")(10)
    one.record(0, 5)
    two.record(0, 1)
    return one.total(), two.total()


def _again():
    meter = get("FlowMeter")(10)
    meter.record(0, 5)
    return meter.total(), meter.total()


expect("Two meters keep separate readings", _apart, (5, 1))
expect("Asking twice doesn't change the total", _again, (5, 5))
```

## Solution

```python
from collections import deque


class FlowMeter:
    def __init__(self, window):
        self._window = window
        self._recent = deque()
        self._total = 0

    def record(self, minute, litres):
        self._recent.append((minute, litres))
        self._total += litres
        while self._recent[0][0] <= minute - self._window:
            _, old = self._recent.popleft()
            self._total -= old

    def total(self):
        return self._total
```

## Restored

The pump house glances at the meter all night, and each glance costs almost nothing.

## Explain

`record` contains a `while` loop. Why does the whole night of readings still take little work?

Model answer: Each reading joins once and leaves at most once. A single call may remove many readings, but across the night the loop can't remove more than were added.

1. The loop never runs more than once in a call.
   Why not: After a long gap, one call can remove many readings.
2. `total` does the expensive part instead.
   Why not: `total` only returns a number that's already up to date.
3. (correct) Each reading can be removed only once, however the removals are spread out.
