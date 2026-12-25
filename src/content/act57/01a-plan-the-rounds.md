---
id: plan-agent-rounds
title: Plan the rounds
system: Work split
symbol: equipment
scene: tests
skills: agent-workflow, sets
---

## Briefing

Yesterday two agents worked at the same time and both rewrote `sheet.py`. Untangling the result took longer than either job. Tomas wants a plan before anyone starts two agents again.

## Objective

Write `plan_rounds(tasks)`. Tasks in the same round run at the same time. A round starts when the one before it has finished.

Each task is a dictionary:

- `"name"`: the task's name.
- `"files"`: a list of the files it will change.
- `"after"`: a list of names of tasks that must finish first. They always appear earlier in `tasks`.

Take the tasks in the order given. Put each one in the earliest round that meets both rules:

1. It comes later than every round that holds a task in its `"after"` list.
2. No task already in that round changes one of the same files.

Return a list of rounds. Each round is a list of names, in the order you placed them. No tasks gives `[]`.

## Concept

Running agents side by side helps when their jobs are independent. Two questions tell you whether they are:

- **Do they change the same file?** Then you'll have two versions to combine by hand.
- **Does one need the other's result?** Then the second agent starts from code that isn't finished, and has to guess.

Files are only a first test. If one job changes what a function returns and another job calls that function, they depend on each other even though no file is shared. Put that in `"after"` yourself. No tool will know it for you.

More agents also means more to review, and you still review one change at a time. If finished changes are already waiting for you, starting another agent only makes the queue longer.

## Hints

1. Keep two things as you go: the round number each task went into, and the set of files each round already changes.
2. The earliest round to try is one later than the latest round among the tasks in `"after"`. With an empty list, try round 0.
3. While that round exists and shares a file with the task, move on to the next one. `files[number] & set(task["files"])` is empty when nothing is shared.

## Starter: guided

```diff
-        while number < len(rounds) and files[number] & set(task["files"]):
+        # Is the next round always free?
+        if number < len(rounds) and files[number] & set(task["files"]):
```

## Starter: standard

```python
def plan_rounds(tasks):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def job(name, files, after=()):
    return {"name": name, "files": list(files), "after": list(after)}

expect("independent jobs share a round", lambda: get("plan_rounds")([job("clock", ["times.py"]), job("report", ["sheet.py"])]),
       [["clock", "report"]])
expect("a job waits for the one it needs",
       lambda: get("plan_rounds")([job("clock", ["times.py"]), job("report", ["sheet.py"], ["clock"])]),
       [["clock"], ["report"]])
expect("three jobs in one file",
       lambda: get("plan_rounds")([job("title", ["sheet.py"]), job("footer", ["sheet.py"]), job("colour", ["sheet.py", "style.py"])]),
       [["title"], ["footer"], ["colour"]], "A task can clash with more than one round. Keep looking until a round has none of its files.")
```

## Hidden checks

```python
expect("no jobs", lambda: get("plan_rounds")([]), [])
expect("a later job can still join an early round",
       lambda: get("plan_rounds")([job("a", ["x.py"]), job("b", ["x.py"]), job("c", ["y.py"])]), [["a", "c"], ["b"]])
expect("the latest of several needed jobs decides",
       lambda: get("plan_rounds")([job("a", ["x.py"]), job("b", ["y.py"], ["a"]), job("c", ["z.py"]), job("d", ["w.py"], ["b", "c"])]),
       [["a", "c"], ["b"], ["d"]])
expect("the latest needed job can be named last",
       lambda: get("plan_rounds")([job("a", ["x.py"]), job("b", ["y.py"], ["a"]), job("c", ["z.py"], ["a", "b"])]),
       [["a"], ["b"], ["c"]], "Look at every name in after, not only the first.")
expect("a needed job and a shared file together",
       lambda: get("plan_rounds")([job("a", ["x.py"]), job("b", ["y.py"], ["a"]), job("c", ["y.py", "z.py"], ["a"])]),
       [["a"], ["b"], ["c"]])
expect("any shared file is a clash",
       lambda: get("plan_rounds")([job("a", ["x.py", "y.py"]), job("b", ["z.py", "y.py"])]), [["a"], ["b"]])
```

## Solution

```python
def plan_rounds(tasks):
    rounds = []
    files = []
    round_of = {}
    for task in tasks:
        number = 0
        for name in task["after"]:
            number = max(number, round_of[name] + 1)
        while number < len(rounds) and files[number] & set(task["files"]):
            number += 1
        if number == len(rounds):
            rounds.append([])
            files.append(set())
        rounds[number].append(task["name"])
        files[number] |= set(task["files"])
        round_of[task["name"]] = number
    return rounds
```

## Restored

Seven jobs go on the wall in three rounds. The two that change `sheet.py` have a line drawn between them.
