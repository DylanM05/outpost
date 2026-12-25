---
id: compare-agent-trials
title: Compare the trials
system: Measurement room
symbol: instrument
scene: tests
skills: agent-workflow, agent-verification
---

## Briefing

Someone added a paragraph to the project notes, ran one job, saw it pass and announced that the notes work. The next job failed. Ines wants the same jobs run many times before and after the change, and the results set side by side.

## Objective

Write `compare_trials(before, after)`. Each argument is a dictionary from a task's name to a list of results, `True` for a pass and `False` for a failure.

Put every task that appears in either dictionary into one group:

- `"unsure"`: it has fewer than 10 results before, or fewer than 10 after. A task missing on one side has 0 there.
- `"better"`: its pass rate rose by at least 35 percentage points, such as from 50% to 90%.
- `"worse"`: its pass rate fell by at least 35 percentage points.
- `"same"`: anything else.

Return a dictionary with all four groups as keys. Each value is a list of task names in alphabetical order, and may be empty.

## Concept

A real agent can pass a job once and fail it the next time with the same brief. One run tells you little about a change to your brief or notes.

A fair comparison needs three things:

- **The same tasks**, each run several times on both sides, starting from the same commit.
- **One change at a time.** If you edit the notes and switch models together, you can't tell which of them did it.
- **Results for each task.** A better average can hide a job that used to work and now fails.

Even ten runs leave room for luck. Suppose a job passes half the time and your change does nothing. Compare ten runs with ten more, and about one time in nine the counts will still differ by four or more. That's why "unsure" and "same" are useful answers. The 10 and the 35 are choices made for this mission. If a decision matters, collect more runs.

You won't do this for every edit. Keep a few typical jobs with checks, and rerun them when you change something you use every day.

## Hints

1. Collect the names first: `sorted(set(before) | set(after))` gives every task once, in order.
2. Ask for the results with `before.get(name, [])`. Test both lengths before you divide, or an empty list causes an error.
3. `sum(results)` counts the passes, because `True` counts as 1. Subtracting two rates can miss an exact 35 points: `69 / 100 - 34 / 100` is `0.3499999999999999`. Whole numbers don't have that problem. Compare `100 * (new_passes * len(old) - old_passes * len(new))` with `35 * len(old) * len(new)`.

## Starter: guided

```diff
-        if len(old) < 10 or len(new) < 10:
+        # Is a long list on one side enough?
+        if len(old) < 10 and len(new) < 10:
```

## Starter: standard

```python
def compare_trials(before, after):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def runs(passed, total):
    return [True] * passed + [False] * (total - passed)

expect("one rises and one falls",
       lambda: get("compare_trials")({"rename": runs(4, 10), "dates": runs(9, 10)}, {"rename": runs(9, 10), "dates": runs(3, 10)}),
       {"better": ["rename"], "worse": ["dates"], "same": [], "unsure": []})
expect("a small change is not news", lambda: get("compare_trials")({"rename": runs(6, 10)}, {"rename": runs(8, 10)}),
       {"better": [], "worse": [], "same": ["rename"], "unsure": []})
expect("three perfect runs after the change", lambda: get("compare_trials")({"rename": runs(4, 12)}, {"rename": runs(3, 3)}),
       {"better": [], "worse": [], "same": [], "unsure": ["rename"]}, "Both sides need at least 10 results.")
```

## Hidden checks

```python
expect("too few before", lambda: get("compare_trials")({"rename": runs(0, 9)}, {"rename": runs(10, 10)})["unsure"], ["rename"])
expect("a task on one side only",
       lambda: get("compare_trials")({"old": runs(5, 10)}, {"new": runs(5, 10)}),
       {"better": [], "worse": [], "same": [], "unsure": ["new", "old"]})
expect("different numbers of runs", lambda: get("compare_trials")({"a": runs(10, 20)}, {"a": runs(10, 10)})["better"], ["a"],
       "Compare pass rates. The number of passes is the same on both sides here.")
expect("exactly 35 points up and down",
       lambda: get("compare_trials")({"up": runs(34, 100), "down": runs(69, 100)}, {"up": runs(69, 100), "down": runs(34, 100)}),
       {"better": ["up"], "worse": ["down"], "same": [], "unsure": []},
       "0.69 - 0.34 comes out just under 0.35 in Python. Compare whole numbers instead, as the last hint shows.")
expect("34 points is not enough",
       lambda: get("compare_trials")({"up": runs(35, 100), "down": runs(69, 100)}, {"up": runs(69, 100), "down": runs(35, 100)})["same"], ["down", "up"])
expect("alphabetical order",
       lambda: get("compare_trials")({"c": runs(1, 10), "a": runs(1, 10), "b": runs(1, 10)}, {"b": runs(9, 10), "c": runs(9, 10), "a": runs(9, 10)})["better"],
       ["a", "b", "c"])
expect("nothing to compare", lambda: get("compare_trials")({}, {}), {"better": [], "worse": [], "same": [], "unsure": []})
```

## Solution

```python
def compare_trials(before, after):
    groups = {"better": [], "worse": [], "same": [], "unsure": []}
    for name in sorted(set(before) | set(after)):
        old = before.get(name, [])
        new = after.get(name, [])
        if len(old) < 10 or len(new) < 10:
            groups["unsure"].append(name)
            continue
        # Whole numbers, because 0.69 - 0.34 comes out just under 0.35.
        change = 100 * (sum(new) * len(old) - sum(old) * len(new))
        enough = 35 * len(old) * len(new)
        if change >= enough:
            groups["better"].append(name)
        elif change <= -enough:
            groups["worse"].append(name)
        else:
            groups["same"].append(name)
    return groups
```

## Restored

The new paragraph helped with one job, hurt another and made no clear difference to the rest. Ines keeps half of it and starts the runs again.
