---
id: plan-your-own-run
title: Plan your own run
system: Your own project
symbol: equipment
scene: tests
skills: agent-workflow, agent-briefs
---

## Briefing

The practice agent follows a script. A real one can surprise you. Ines suggests a small job on a project of your own, with the same habits you used in the control room.

This exercise is optional. The Agentic work path is complete without it.

## Objective

Choose a coding agent you can already use and a small job on your own computer. Then fill in `plan` below, before you start the agent.

- `"job"`: what should be different afterwards, in one sentence.
- `"start"`: the hash of the commit you start from. `git rev-parse --short HEAD` prints it.
- `"may_change"`: a list of the files or folders the agent may change.
- `"check"`: a command that shows whether the job is done.
- `"by_hand"`: one input you'll try yourself, and the result you expect.
- `"private"`: what the agent mustn't read or send, or why there's nothing private in the project.
- `"stop_after"`: the minutes you'll give it before you stop and think, from 5 to 30.

Outpost never sees your project. It checks that the plan is filled in, and you judge whether it's a good one. This exercise doesn't count as evidence for any skill.

## Concept

Most coding agents send your brief and the files they read to the company that runs the model. Some charge for each run. Before you start:

- Use a project that's yours, or one whose owner has said yes. At work, follow your employer's rules.
- Look for passwords, keys and other people's data. Move them somewhere the agent can't read.
- Check what the agent is allowed to do without asking, and what a run may cost. If it has a sandbox, turn it on.
- Commit your work and make a new branch, so that `git diff` shows only what the agent did.

Pick a job you could do yourself in half an hour, or you won't be able to tell a good result from a bad one. Ask for a plan first, and correct what it assumes. Good first jobs are a small bug you can reproduce, a missing test or a new option on a command.

If you don't have an agent, or can't use one on your code, stop here. You haven't missed anything the path needs.

## Hints

1. If you can't name a command for `"check"`, the job isn't clear enough yet. Make it smaller.
2. For `"by_hand"`, choose a case at the edge of the rule: an empty list, a missing file or the exact limit. Give the input and the result.
3. Copy the short hash from `git rev-parse --short HEAD`. `"may_change"` is a list, even for one file: `["app/dates.py"]`.

## Starter

```python
# Replace every value with your own.
plan = {
    "job": "",
    "start": "",           # from git rev-parse --short HEAD
    "may_change": [],      # such as ["app/dates.py", "tests/test_dates.py"]
    "check": "",           # such as "pytest -q"
    "by_hand": "",         # an input, and the result you expect
    "private": "",
    "stop_after": 0,
}
```

## Checks

```python
import re

def field(name):
    return get("plan").get(name)

def words(name, least):
    value = field(name)
    return isinstance(value, str) and len(value.split()) >= least

def paths():
    value = field("may_change")
    return isinstance(value, list) and len(value) > 0 and all(isinstance(path, str) and path.strip() for path in value)

check("The job is one sentence", lambda: words("job", 4), "Say what should be different afterwards.")
check("You know where you started", lambda: isinstance(field("start"), str) and re.fullmatch(r"[0-9a-f]{7,40}", field("start").strip()),
      "Commit your work, then copy the hash that git rev-parse --short HEAD prints. Keep it in quotes.")
check("The agent has limits", paths, "List the files or folders it may change, each in quotes.")
check("There's a command to run", lambda: words("check", 1), "Name a command that fails before the job is done and passes afterwards.")
check("You'll try one case yourself", lambda: words("by_hand", 3), "Give an input and the result you expect.")
check("You've thought about private data", lambda: words("private", 3), "Say what the agent mustn't read, or why nothing in the project is private.")
check("You'll stop in good time", lambda: type(field("stop_after")) in (int, float) and 5 <= field("stop_after") <= 30, "Choose from 5 to 30 minutes.")
```

## Solution

```python
# An example. Yours will be about your own project.
plan = {
    "job": "The export command should skip empty rows instead of crashing.",
    "start": "4f2a91c",
    "may_change": ["notes/export.py", "tests/test_export.py"],
    "check": "pytest -q tests/test_export.py",
    "by_hand": "A file with only a header should export zero rows.",
    "private": "The real notes stay out. The project folder holds sample files only.",
    "stop_after": 20,
}
```

## Restored

The plan is on paper before the agent has read a single file. Now write the brief from it, run the agent on its own branch and come back with what happened.
