---
id: put-the-rule-where-it-holds
title: Put the rule where it holds
system: Measurement room
symbol: instrument
scene: tests
skills: agent-workflow, agent-context
---

## Briefing

The project notes have grown to two hundred lines. They hold a release procedure, a plea never to touch the roster, a tour of the folders and a reminder about last Tuesday's job. Mara wants every line moved to where it does some good, or thrown out.

## Objective

Write `place(rule)`. `rule` is a dictionary:

- `"must_hold"`: `True` if breaking it even once would do real harm.
- `"checkable"`: `True` if a program can tell whether it was broken.
- `"in_code"`: `True` if an agent would learn it by reading the project.
- `"needed"`: `"once"` for this job only, `"sometimes"` for one kind of job, or `"always"`.

Return the first answer that fits:

1. `"enforce"` if it must hold and a program can check it.
2. `"person"` if it must hold and no program can check it.
3. `"brief"` if it's needed once.
4. `"nowhere"` if it's in the code already.
5. `"skill"` if it's needed sometimes.
6. `"notes"` if it's needed always.

## Concept

There are two kinds of instruction. Some are **read**: the brief, the notes, a skill. The model reads them, usually follows them and sometimes doesn't. Others are **enforced**: a permission, a hook, a required check on the server. A program applies those every time, whatever the model decided.

- **Brief**: what's true for this job.
- **Notes**, such as `AGENTS.md`: what every job needs and the code doesn't show. They're read on every run, so keep them short.
- **Skill**: a procedure for one kind of job, in a file of its own. Many tools show the agent only its name and description, and open the rest when a job calls for it. A release checklist belongs here.
- **Hook**: a command the tool runs by itself at a fixed moment, such as after each edit or before the agent may stop.
- **A person**: a decision no program can make, such as whether to deploy.

If you're adding capital letters to a line, it's probably in the wrong place. With newer models, shouting can also make them apply a rule where it doesn't fit. Move it to something that enforces it, or say why it matters.

Keep the enforced list short as well. A hook that blocks good work gets switched off, and a preference doesn't need one.

Go over all of this when you change models. Advice written for an older one can hold a newer one back.

## Hints

1. Ask about harm first. What does each answer depend on if the rule must hold?
2. Work down the Objective's list with one `if` for each line. An `if` that returns needs no `else`.
3. After `"brief"` and `"nowhere"`, only `"sometimes"` and `"always"` are left.

## Starter: guided

```diff
-    if rule["must_hold"]:
-        return "enforce" if rule["checkable"] else "person"
+    # Can a program check every rule that has to hold?
+    if rule["must_hold"]:
+        return "enforce"
```

## Starter: standard

```python
def place(rule):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def rule(needed="always", must_hold=False, checkable=False, in_code=False):
    return {"must_hold": must_hold, "checkable": checkable, "in_code": in_code, "needed": needed}

expect("never edit the live roster", lambda: get("place")(rule(must_hold=True, checkable=True)), "enforce")
expect("only deploy when the ridge is quiet", lambda: get("place")(rule("sometimes", must_hold=True)), "person", "No program knows whether tonight is quiet.")
expect("the test command", lambda: get("place")(rule()), "notes")
expect("how to cut a release", lambda: get("place")(rule("sometimes")), "skill")
```

## Hidden checks

```python
expect("a tour of the folders", lambda: get("place")(rule(in_code=True)), "nowhere", "An agent reads the project anyway.")
expect("today's file name", lambda: get("place")(rule("once")), "brief")
expect("needed once and in the code", lambda: get("place")(rule("once", in_code=True)), "brief", "Naming the file in the brief still saves a search.")
expect("a checkable preference", lambda: get("place")(rule(checkable=True)), "notes", "It's only a preference, so it can stay a line to read.")
expect("must hold, even for one job", lambda: get("place")(rule("once", must_hold=True, checkable=True)), "enforce")
expect("one deploy that needs a decision", lambda: get("place")(rule("once", must_hold=True)), "person", "It's needed once, and it still has to hold.")
expect("must hold and in the code", lambda: get("place")(rule(must_hold=True, checkable=True, in_code=True)), "enforce", "Being able to read a rule isn't the same as keeping it.")
expect("sometimes and in the code", lambda: get("place")(rule("sometimes", in_code=True)), "nowhere")
```

## Solution

```python
def place(rule):
    if rule["must_hold"]:
        return "enforce" if rule["checkable"] else "person"
    if rule["needed"] == "once":
        return "brief"
    if rule["in_code"]:
        return "nowhere"
    if rule["needed"] == "sometimes":
        return "skill"
    return "notes"
```

## Restored

The notes fit on one screen. The roster has a lock instead of a plea, and the release steps wait in a file of their own until someone needs them.
