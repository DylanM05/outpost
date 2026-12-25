---
id: maintenance-longest-online-stretch
title: Find the missing stretch
system: Weather sensors
symbol: instrument
scene: tests
skills: debugging
reviewSkill: debugging
prerequisite: cold-snap
---

## Briefing

The radio has been up for days, but the uptime report says its best stretch was two checks long. The program doesn't crash. It just gives the wrong answer for some lists.

## Objective

Fix `longest_online(checks)`. `checks` is a list of `True` (online) and `False` (offline) values. Return the length of the longest run of `True` values in a row, wherever the run is in the list. Return `0` if there are none.

```python
longest_online([True, True, False, True, True, True])  # 3
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Try a list where the longest run is at the start, then one where it is at the end. Which gives the wrong answer?
2. `longest` only changes when the loop meets a `False`. What happens to a run that reaches the end of the list?
3. Compare `streak` with `longest` every time `streak` grows, or once more after the loop.

## Starter

```python
def longest_online(checks):
    longest = 0
    streak = 0
    for online in checks:
        if online:
            streak += 1
        else:
            if streak > longest:
                longest = streak
            streak = 0
    return longest


print(longest_online([True, True, False, True, True, True]))
```

## Checks

```python
expect("Longest run at the end", lambda: get("longest_online")([True, True, False, True, True, True]), 3)
expect("Longest run at the start", lambda: get("longest_online")([True, True, True, False, True]), 3)
```

## Hidden checks

```python
expect("Always online", lambda: get("longest_online")([True] * 6), 6)
expect("Never online", lambda: get("longest_online")([False, False]), 0)
expect("Longest run in the middle", lambda: get("longest_online")([True, False, True, True, False, True]), 2)
expect("No checks", lambda: get("longest_online")([]), 0)
```

## Solution

```python
def longest_online(checks):
    longest = 0
    streak = 0
    for online in checks:
        if online:
            streak += 1
            if streak > longest:
                longest = streak
        else:
            streak = 0
    return longest
```

## Restored

The uptime report now counts the stretch that is still going. The radio has been up longer than anyone thought.
