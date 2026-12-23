---
id: follow-one-run
kind: predict
title: Follow one run
system: Shift handover
symbol: instrument
scene: console
skills: agent-workflow, reading-code
---

## Briefing

The ridge is taking on coding agents. An agent is a program built around a language model. It can read files, edit them and run commands, and it keeps going until it decides it's finished. Before you give one a job, see what makes it stop.

This path needs Python functions, the terminal, Git and `pytest`. If those are new, start with Python and come back after Job I.

## Objective

Type what this small model of an agent prints. Keep track of `code` and of how many times the loop runs.

## Concept

Most coding agents repeat the same three steps: make a change, look at the result, decide what to do next. In this program the drafts are fixed, so you can trace them. A real agent writes each draft from what it has seen so far.

The step that matters most is the look. `check` runs the draft and answers yes or no. Without it, the loop has no way to tell a good draft from a bad one.

Your job sits on both sides of the loop. You choose the goal and the check before it starts, and you decide whether to keep the result after it stops.

## Hints

1. Work out `check` for each draft in turn. The check calls the draft with 3 and wants 6 back.
2. The first draft gives 9 and the second gives 5. Neither is 6, so the loop goes on.
3. `break` leaves the loop as soon as a draft passes, so the last draft is never tried.

## Program

```python
drafts = [
    lambda n: n * n,
    lambda n: n + 2,
    lambda n: n + n,
    lambda n: n * 2,
]


def check(code):
    return code(3) == 6


tries = 0
for code in drafts:
    tries += 1
    print("try", tries, "gives", code(3))
    if check(code):
        print("done")
        break

print(tries, "tries")
```

## Output

```text
try 1 gives 9
try 2 gives 5
try 3 gives 6
done
3 tries
```

## Restored

The handover sheet gains its first line: the loop stops when the check says so. Whoever writes the check decides what finished means.
