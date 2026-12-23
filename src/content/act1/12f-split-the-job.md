---
id: split-the-job
title: Split the job
system: Job board
symbol: controller
scene: tests
skills: functions, strings, dictionaries, lists
---

## Briefing

The remote huts send their job cards over the radio as lines of text. The crew wants one number from them: how many hours of work are left. That takes a few steps, and one long function doing all of them would be hard to check. Give each step a function of its own.

## Objective

Each line has a system, a number of hours, and `open` or `done`, with spaces between them:

```text
heater 6 open
beacon 8 done
```

Write three functions:

1. `read_card(line)` turns one line into a dictionary with the keys `"system"`, `"hours"` (a whole number) and `"done"` (`True` or `False`).
2. `unfinished(jobs)` takes a list of those dictionaries and returns a list of the ones that aren't done, in the same order.
3. `hours_left(lines)` takes the list of lines and returns the total hours of the unfinished jobs. It must call `read_card` for each line, and `unfinished` to pick the jobs.

```python
read_card("heater 6 open")  # {"system": "heater", "hours": 6, "done": False}
hours_left(["heater 6 open", "beacon 8 done", "pump 2 open"])  # 8
```

With no lines, the total is `0`.

## Concept

When a job has several steps, write a small function for each step and one more that calls them in order. Each function does one thing, and its name says what.

Here's the same idea with crate labels:

```python
def read_label(text):
    parts = text.split("-")
    return {"item": parts[0], "count": int(parts[1])}


def total_count(labels):
    total = 0
    for text in labels:
        crate = read_label(text)
        total += crate["count"]
    return total


print(total_count(["fuel-12", "rope-3"]))  # 15
```

`total_count` doesn't need to know how a label is split. It asks `read_label` and uses the record it gets back.

This makes mistakes easier to find. If the total is wrong, call `read_label("fuel-12")` on its own. If that's right, the fault is in the next step.

Every step hands its result to the next one with `return`. A function that only prints its result gives the next step nothing to work with.

## Hints

1. Write and try one function at a time. Start with `read_card`, and print what it returns for one line.
2. In `read_card`, `line.split()` gives three pieces of text. Convert the hours with `int()`. For `"done"`, compare the last piece: `parts[2] == "done"` is already `True` or `False`.
3. In `hours_left`, append `read_card(line)` to a list for each line. Then loop over `unfinished(jobs)` and add up each `job["hours"]`.

## Starter: guided

```diff
-    for job in unfinished(jobs):
+    # Which jobs still have hours left?
+    for job in jobs:
```

## Starter: standard

```python
def read_card(line):
    # Return a dictionary with "system", "hours" and "done".
    return {}


def unfinished(jobs):
    # Return the jobs that aren't done.
    return []


def hours_left(lines):
    # Use the two functions above, then add up the hours.
    return 0
```

## Starter: challenge

```python
```

## Checks

```python
expect('read_card("heater 6 open")', lambda: get("read_card")("heater 6 open"), {"system": "heater", "hours": 6, "done": False})
expect(
    "unfinished(one open job and one done)",
    lambda: get("unfinished")([
        {"system": "heater", "hours": 6, "done": False},
        {"system": "beacon", "hours": 8, "done": True},
    ]),
    [{"system": "heater", "hours": 6, "done": False}],
)
expect(
    "hours_left(two open jobs and one done)",
    lambda: get("hours_left")(["heater 6 open", "beacon 8 done", "pump 2 open"]),
    8,
    "Add up only the jobs that unfinished gives you.",
)
```

## Hidden checks

```python
def steps_used():
    # Notes which of the learner's functions hours_left calls.
    names, called = ("read_card", "unfinished"), []
    real = {name: get(name) for name in names}

    def watch(name):
        def step(*args, **kwargs):
            called.append(name)
            return real[name](*args, **kwargs)
        return step

    for name in names:
        namespace[name] = watch(name)
    try:
        get("hours_left")(["heater 6 open", "beacon 8 done"])
    finally:
        namespace.update(real)
    return (called.count("read_card"), "unfinished" in called)


expect('read_card("mast 12 done")', lambda: get("read_card")("mast 12 done"), {"system": "mast", "hours": 12, "done": True})
expect("unfinished([])", lambda: get("unfinished")([]), [])
expect("hours_left([])", lambda: get("hours_left")([]), 0)
expect("hours_left(every job done)", lambda: get("hours_left")(["core 5 done", "pump 1 done"]), 0)
expect(
    "hours_left calls read_card for each of two lines, and unfinished",
    steps_used,
    (2, True),
    "Let hours_left use your other two functions instead of repeating their work.",
)
```

## Solution

```python
def read_card(line):
    parts = line.split()
    return {"system": parts[0], "hours": int(parts[1]), "done": parts[2] == "done"}


def unfinished(jobs):
    waiting = []
    for job in jobs:
        if not job["done"]:
            waiting.append(job)
    return waiting


def hours_left(lines):
    jobs = []
    for line in lines:
        jobs.append(read_card(line))
    total = 0
    for job in unfinished(jobs):
        total += job["hours"]
    return total


print(hours_left(["heater 6 open", "beacon 8 done", "pump 2 open"]))
```

## Restored

Eight hours of work left, across every hut. The crew plans the day around that number, and the three small functions go into the toolbox for the next pile of cards.
