---
id: read-the-job-cards
title: Read the job cards
system: Job board
symbol: controller
scene: tests
skills: dictionaries, lists, loops
---

## Briefing

The outage left a pile of repairs. The crew has written a card for each one: which system it's for, how many hours it needs, and whether it's done. Before the next shift starts, they want to know which long jobs are still waiting.

## Objective

Write `long_jobs(jobs, limit)`. `jobs` is a list of dictionaries, one for each card. Every card has the same three keys:

- `"system"`: the system's name
- `"hours"`: the hours the job needs, a whole number
- `"done"`: `True` if the job is finished, `False` if it isn't

Return a list of the system names for the jobs that **aren't done** and need **more than** `limit` hours. Keep them in the order of the cards.

```python
jobs = [
    {"system": "heater", "hours": 6, "done": False},
    {"system": "pump", "hours": 2, "done": False},
    {"system": "beacon", "hours": 8, "done": True},
]
long_jobs(jobs, 4)  # ["heater"]
```

The pump job is short, and the beacon job is already done.

## Concept

At the depot, one dictionary held a count for every label. A dictionary can also describe **one thing**, with a key for each fact about it:

```python
crate = {"label": "fuel", "weight": 40, "sealed": True}
print(crate["label"])   # fuel
print(crate["weight"])  # 40
```

A dictionary used this way is often called a **record**. Put several records in a list, and you can loop over them like any other list. Each pass gives you one whole record, and you look up the facts you need by key:

```python
crates = [
    {"label": "fuel", "weight": 40, "sealed": True},
    {"label": "rope", "weight": 5, "sealed": False},
]
for crate in crates:
    print(crate["label"], crate["weight"])
```

A value that's already `True` or `False` can go straight into an `if`. `if crate["sealed"]:` runs for sealed crates, and `if not crate["sealed"]:` runs for the others.

Much of the data you'll meet looks like this. A list of orders, users or readings is usually a list of records.

## Hints

1. Loop over the cards one at a time. What three facts can you look up on each card, and which two decide whether it belongs in the answer?
2. Start with an empty list. Inside the loop, `job["hours"]` and `job["done"]` give you the two facts to test.
3. Use `if not job["done"] and job["hours"] > limit:`, then append `job["system"]`. Return the list after the loop.

## Starter: guided

```diff
-        if not job["done"] and job["hours"] > limit:
+        # Should a finished job be on this list?
+        if job["hours"] > limit:
```

## Starter: standard

```python
def long_jobs(jobs, limit):
    # Return the system names of the unfinished jobs over the limit.
    return []
```

## Starter: challenge

```python
```

## Checks

```python
expect(
    "Two long jobs and a short one",
    lambda: get("long_jobs")([
        {"system": "heater", "hours": 6, "done": False},
        {"system": "pump", "hours": 2, "done": False},
        {"system": "core", "hours": 5, "done": False},
    ], 4),
    ["heater", "core"],
)
expect(
    "A long job that's already done",
    lambda: get("long_jobs")([
        {"system": "heater", "hours": 6, "done": False},
        {"system": "beacon", "hours": 8, "done": True},
    ], 4),
    ["heater"],
    "Look at each card's done value as well as its hours.",
)
```

## Hidden checks

```python
expect("No cards", lambda: get("long_jobs")([], 4), [])
expect(
    "A job of exactly the limit",
    lambda: get("long_jobs")([{"system": "mast", "hours": 4, "done": False}], 4),
    [],
    "Only list jobs that need more than the limit.",
)
expect(
    "The same system twice",
    lambda: get("long_jobs")([
        {"system": "pump", "hours": 3, "done": False},
        {"system": "drone", "hours": 1, "done": True},
        {"system": "pump", "hours": 9, "done": False},
    ], 2),
    ["pump", "pump"],
    "Each unfinished card counts, even when two cards name the same system.",
)
```

## Solution

```python
def long_jobs(jobs, limit):
    waiting = []
    for job in jobs:
        if not job["done"] and job["hours"] > limit:
            waiting.append(job["system"])
    return waiting


print(long_jobs([
    {"system": "heater", "hours": 6, "done": False},
    {"system": "beacon", "hours": 8, "done": True},
], 4))
```

## Restored

The long jobs go up on the board first. The day shift starts on the heater, and nobody repairs the beacon twice.
