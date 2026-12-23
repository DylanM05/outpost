---
id: count-human-minutes
title: Count your minutes
system: Measurement room
symbol: instrument
scene: tests
skills: agent-workflow, dictionaries
---

## Briefing

Tomas sends one-line requests and says he's the fastest person on the ridge. Ines takes ten minutes over each brief. Both are sure their way is better, so Mara kept a log of the time it took them.

## Objective

Each run in the log is a dictionary:

- `"brief"`, `"review"` and `"rework"`: minutes a person spent on each. Rework is fixing the result or asking again.
- `"wait"`: minutes the agent took.
- `"blocked"`: `True` if the person could do nothing else while waiting.
- `"accepted"`: `True` if the change was kept.

Write two functions.

1. `minutes_per_change(runs)` adds up the human minutes of **every** run, kept or not, and divides by the number of accepted changes. Waiting counts only when `"blocked"` is `True`. If nothing was accepted, return `None`.
2. `better_way(first, second)` takes two lists of runs. Return `"first"` or `"second"`, whichever needs fewer minutes per change, or `"same"` if they're equal. A way with no accepted changes loses to one that has some. If neither has any, return `"same"`.

## Concept

The agent's own speed is easy to notice and says little about how much you get done. Your time is the scarce part, so measure that: the human minutes it takes to get one change you keep.

Count the work around the run. A short brief can save five minutes at the start and cost thirty in review and rework. A rejected run costs time as well, and it leaves nothing behind, so its minutes belong to the changes you did keep.

Waiting is only a cost when it holds you up. Twenty minutes in the background while you review something else is close to free. Five minutes spent watching the screen is five minutes gone.

A rough note of the times for a week is enough to start with. Compare similar jobs, or you'll measure how hard the jobs were. And minutes don't show everything: a bug that turns up next month costs time too.

## Hints

1. Which runs cost someone time? Which runs count as a finished change? These are two different sets.
2. Go through every run and add brief, review and rework. Add the wait if `run["blocked"]`. Count the accepted runs separately.
3. In `better_way`, deal with `None` before you compare. `None < 5` is an error in Python.

## Starter: guided

```diff
-        total += run["brief"] + run["review"] + run["rework"]
+        # What did a rejected run cost?
+        if run["accepted"]:
+            total += run["brief"] + run["review"] + run["rework"]
```

## Starter: standard

```python
def minutes_per_change(runs):
    pass


def better_way(first, second):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def job(brief, wait, review, rework, accepted=True, blocked=False):
    return {"brief": brief, "wait": wait, "blocked": blocked, "review": review, "rework": rework, "accepted": accepted}

one_line = [job(1, 4, 15, 25, blocked=True), job(1, 3, 10, 0, accepted=False), job(1, 5, 12, 20, blocked=True)]
careful = [job(10, 12, 6, 0), job(10, 15, 8, 4)]

expect("careful briefs", lambda: get("minutes_per_change")(careful), 19)
expect("one-line requests", lambda: get("minutes_per_change")(one_line), 47, "Add the minutes of rejected runs too, then divide by the accepted ones.")
expect("the slower start wins", lambda: get("better_way")(one_line, careful), "second")
```

## Hidden checks

```python
expect("waiting while blocked counts", lambda: get("minutes_per_change")([job(2, 30, 3, 0, blocked=True)]), 35)
expect("waiting in the background doesn't", lambda: get("minutes_per_change")([job(2, 30, 3, 0)]), 5)
expect("an answer that isn't a whole number", lambda: get("minutes_per_change")([job(2, 0, 1, 0), job(1, 0, 1, 0)]), 2.5, "Divide with /. The // operator throws the half away.")
expect("nothing accepted", lambda: get("minutes_per_change")([job(1, 1, 1, 1, accepted=False)]), None)
expect("no runs", lambda: get("minutes_per_change")([]), None)
expect("the first can win", lambda: get("better_way")(careful, one_line), "first")
expect("a tie", lambda: get("better_way")(careful, careful), "same")
expect("some beats none", lambda: get("better_way")([job(1, 1, 1, 1, accepted=False)], careful), "second")
expect("some beats none, the other way round", lambda: get("better_way")(careful, []), "first")
expect("neither has any", lambda: get("better_way")([], [job(1, 1, 1, 1, accepted=False)]), "same")
expect("a change that took no time at all still counts", lambda: get("better_way")([job(0, 9, 0, 0)], careful), "first",
       "0 minutes is a real result. Compare with None instead of testing whether the number is truthy.")
```

## Solution

```python
def minutes_per_change(runs):
    total = 0
    accepted = 0
    for run in runs:
        total += run["brief"] + run["review"] + run["rework"]
        if run["blocked"]:
            total += run["wait"]
        if run["accepted"]:
            accepted += 1
    if accepted == 0:
        return None
    return total / accepted


def better_way(first, second):
    a = minutes_per_change(first)
    b = minutes_per_change(second)
    if a == b:
        return "same"
    if b is None or (a is not None and a < b):
        return "first"
    return "second"
```

## Restored

One-line requests cost 47 minutes for each change that was kept. Careful briefs cost 19. Tomas asks Ines for a copy of hers.
