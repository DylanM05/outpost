---
id: find-the-gaps-in-a-brief
title: Find the gaps
system: Brief desk
symbol: equipment
scene: tests
skills: agent-briefs, strings, conditionals
---

## Briefing

Six briefs are waiting in the tray. One says "make it better" and stops there. A small program can catch the gaps before an agent fills them with guesses.

## Objective

Write `brief_problems(brief)`. `brief` is a dictionary of text. It can have the keys `"goal"`, `"limits"` and `"done when"`, and any of them can be missing.

Return a list of problems in this order:

1. `"goal"` if the goal is missing or blank.
2. `"limits"` if the limits are missing or blank.
3. `"check"` if `"done when"` has no command. A command is text in backticks whose first word is in `COMMANDS`.
4. `"vague: "` and the phrase, for each phrase in `VAGUE` that appears in the goal. Ignore capitals and keep the order of `VAGUE`.

Text that holds only spaces or newlines is blank. A brief with nothing wrong gives `[]`.

`COMMANDS`, `VAGUE` and `ticked(text)` are supplied. `ticked` returns the pieces of text in backticks, so ``ticked("Run `pytest -q`.")`` gives `["pytest -q"]`. No piece is ever blank.

## Concept

An agent rarely refuses a thin brief. It often fills the gap with a guess and carries on, and you find the guess in the diff.

Before you send a brief, look for three things:

- **Goal**: what will be different, in words someone else could test. "Make it better" leaves the agent to choose what better means. "Print long names in one column" doesn't.
- **Limits**: what must stay as it is.
- **Check**: a command that answers yes or no. A file name in backticks isn't a command.

A program can spot a missing part. It can't tell whether the goal is the right one, so read the brief once as if you knew nothing about the job.

## Hints

1. A key may be missing. `brief.get("goal", "")` gives empty text instead of an error, and `.strip()` removes spaces and newlines from the ends.
2. For the check, go through `ticked(...)` and look at the first word of each piece: `piece.split()[0]`. One command is enough.
3. For the phrases, compare with `goal.lower()`. Loop over `VAGUE` and append `"vague: " + phrase` when the phrase is in it.

## Provided

```python
import re

COMMANDS = ["pytest", "python3", "npm", "make", "bash"]
VAGUE = ["make it better", "clean it up", "and so on"]


def ticked(text):
    pieces = re.findall(r"`([^`]+)`", text)
    return [piece.strip() for piece in pieces if piece.strip()]
```

## Starter: guided

```diff
-        if piece.split()[0] in COMMANDS:
+        # Is everything in backticks a command?
+        if piece:
```

## Starter: standard

```python
def brief_problems(brief):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def problems(**parts):
    return get("brief_problems")({name.replace("_", " "): text for name, text in parts.items()})

FINE = {"goal": "Print long names in one column.", "limits": "Only change `labels.py`.", "done_when": "`pytest -q` passes."}

expect("a complete brief", lambda: problems(**FINE), [])
expect("only a vague goal", lambda: problems(goal="Make it better"), ["limits", "check", "vague: make it better"])
expect("a file name isn't a check", lambda: problems(**{**FINE, "done_when": "`labels.py` works."}), ["check"],
       "`labels.py` is in backticks, but its first word isn't in COMMANDS.")
```

## Hidden checks

```python
expect("an empty brief", lambda: problems(), ["goal", "limits", "check"])
expect("blank parts", lambda: problems(goal=" \n", limits="  ", done_when="\n"), ["goal", "limits", "check"],
       "Text with only spaces and newlines counts as blank.")
expect("a command without backticks", lambda: problems(**{**FINE, "done_when": "pytest passes"}), ["check"])
expect("a file name, then a command", lambda: problems(**{**FINE, "done_when": "`labels.py` is right when `python3 check.py` passes."}), [],
       "Look at every piece in backticks. One command is enough.")
expect("two vague phrases", lambda: problems(**{**FINE, "goal": "Clean it up and make it BETTER."}),
       ["vague: make it better", "vague: clean it up"], "Report each phrase, in the order of VAGUE.")
expect("a vague phrase in the limits", lambda: problems(**{**FINE, "limits": "Leave the docs, and so on."}), [], "Only the goal is searched for vague phrases.")
expect("a file named after a command", lambda: problems(**{**FINE, "done_when": "See `pytest.ini`."}), ["check"], "Compare the whole first word.")
```

## Solution

```python
def brief_problems(brief):
    goal = brief.get("goal", "")
    problems = []
    if not goal.strip():
        problems.append("goal")
    if not brief.get("limits", "").strip():
        problems.append("limits")

    has_command = False
    for piece in ticked(brief.get("done when", "")):
        if piece.split()[0] in COMMANDS:
            has_command = True
    if not has_command:
        problems.append("check")

    for phrase in VAGUE:
        if phrase in goal.lower():
            problems.append("vague: " + phrase)
    return problems
```

## Restored

Four of the six briefs go back with a short list pinned to them. "Make it better" returns an hour later as two sentences and a test command.
