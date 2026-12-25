---
id: prove-quiet-hours
title: Prove the quiet hours
system: Capstone bay
symbol: controller
scene: tests
skills: testing, conditionals
---

## Briefing

The operators' next request adds quiet hours to the broker. Before anyone touches the delivery code, the night crew wants tests for the rule itself. A pager that goes silent during a storm warning is worse than no pager.

## Objective

Test `should_deliver(hour, start, end, priority)`. `hour` runs from `0` to `23`. A subscription with quiet hours from `start` to `end` gets no `"normal"` alerts from the hour `start` up to, but not including, the hour `end`. A window like `22` to `6` crosses midnight. Equal start and end hours disable quiet hours. An `"emergency"` alert always gets through.

Write a few tests. **Run** tries one broken version. **Submit** adds two more.

## Concept

Each test should pin one rule. Pick an input where a wrong rule would give a different answer from the right one.

Ranges are easiest to get wrong at their edges. If quiet hours run from `9` to `17`, the hours worth checking are `9`, the first quiet hour, and `17`, the first loud one. An hour in the middle passes for almost any version.

```python
assert should_deliver(12, 9, 17, "normal") == False
assert should_deliver(17, 9, 17, "normal") == True
```

## Setup

```text
python-tests
```

## Subject

```python
def in_quiet_hours(hour, start, end):
    if start is None or end is None or start == end:
        return False
    if start < end:
        return start <= hour < end
    return hour >= start or hour < end


def should_deliver(hour, start, end, priority):
    if priority == "emergency":
        return True
    return not in_quiet_hours(hour, start, end)
```

## Hints

1. Use a window that crosses midnight, such as `22` to `6`. Pick an hour after midnight and decide whether a normal alert gets through.
2. Check the hour the window ends. With `22` to `6`, is a normal alert at hour `6` delivered?
3. Send an `"emergency"` alert at an hour you already know is quiet.

## Starter: guided

```python
assert should_deliver(12, 9, 17, "normal") == False
# Check a window that crosses midnight, such as 22 to 6.
# Check the hour that window ends.
# Check an emergency during quiet hours.
```

## Starter: standard

```python
# Check a window that crosses midnight, its last edge,
# and an emergency during quiet hours.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "return hour >= start or hour < end", "return start <= hour < end", "Version 1 forgets windows that cross midnight. Try quiet hours from 22 to 6 at an hour after midnight.")
```

## Hidden checks

```python
caught(2, "if priority == \"emergency\":\n        return True\n    ", "", "Version 2 holds back emergencies like any other alert. Send one during quiet hours.")
caught(3, "or hour < end", "or hour <= end", "Version 3 keeps a midnight window quiet one hour too long. Check the hour a window like 22 to 6 ends.")
```

## Solution

```python
assert should_deliver(2, 22, 6, "normal") == False
assert should_deliver(6, 22, 6, "normal") == True
assert should_deliver(2, 22, 6, "emergency") == True
```

## Restored

The night crew signs off on the rule. Normal alerts leave the pager silent overnight, the window lets go on the hour it ends, and a storm warning still wakes someone at two in the morning.

## Explain

The guided starter checks hour `12` inside a `9` to `17` window. Why is that test weak on its own?

Model answer: Any version that treats `9` to `17` as quiet at all agrees that noon is quiet. Only the edges, `9` and `17`, and a window that crosses midnight separate the right rule from close mistakes, so a middle hour cannot catch them.

1. (correct) Hour `12` is quiet under the right rule and under most broken ones, so it cannot tell them apart.
2. Hour `12` is outside the window, so the test checks nothing.
   Why not: `9 <= 12 < 17`, so noon is inside the window and the alert is held back.
3. Tests should only use windows that cross midnight.
   Why not: Daytime windows matter too. The problem is choosing an hour that every version gets right.
4. `assert` cannot compare booleans with `==`.
   Why not: `should_deliver(...) == False` is a normal comparison, and the assert fails if it is not true.
