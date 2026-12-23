---
id: choose-who-does-it
title: Choose who does it
system: Shift handover
symbol: instrument
scene: tests
skills: agent-workflow, conditionals
---

## Briefing

Twelve jobs are waiting and the crew wants to hand all of them to the agent. Some are a good fit. Others need a decision only a person can make, or could do damage before anyone looks.

## Objective

Write `who_does_it(job)`. `job` is a dictionary with three `True` or `False` values:

- `"clear"`: someone could say exactly what finished looks like.
- `"checkable"`: a test or command can show whether the work is right.
- `"undoable"`: a mistake can be undone before it hurts anyone.

Return the first answer that fits:

1. `"you"` if the job isn't clear. Decide what you want first.
2. `"together"` if it can't be undone. The agent can prepare it, and you carry it out.
3. `"together"` if it isn't checkable. You'll have to judge the result yourself.
4. `"agent"` otherwise.

## Concept

Working with an agent changes your job. You type less code. You spend more time deciding what should happen, giving the agent what it needs and checking what comes back. You're still responsible for whatever gets merged.

Three questions help you decide what to hand over. Do I know what I want? Can I check it cheaply? What happens if it's wrong? "Rename this function everywhere" passes all three when there are tests. "Make the app nicer" fails the first. "Delete the old customer records" fails the last.

The answer can change. Write a test, and a job that wasn't checkable becomes one you can hand over.

There's one more question while you're learning: do I want to be able to do this myself? In a 2026 study by Anthropic, 52 engineers learned a new Python library. Those who worked with an AI assistant scored 50% on a quiz straight afterwards, and those who coded by hand scored 67%. Within the first group, people who asked for explanations tended to do better than people who only took the code. It's a small study, but the habit is cheap: ask why, and don't merge a change you couldn't explain to someone else.

## Hints

1. Test the questions in the order the Objective gives them. The first one that applies decides.
2. `if not job["clear"]:` is the first question. Return `"you"` there.
3. The second and third questions share an answer: `if not job["undoable"] or not job["checkable"]:` returns `"together"`.

## Starter: guided

```diff
-    if not job["undoable"] or not job["checkable"]:
+    # Is one missing safeguard enough to need a person?
+    if not job["undoable"] and not job["checkable"]:
```

## Starter: standard

```python
def who_does_it(job):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def ask(clear, checkable, undoable):
    return get("who_does_it")({"clear": clear, "checkable": checkable, "undoable": undoable})

expect("fix a failing test on a branch", lambda: ask(True, True, True), "agent")
expect("delete old records, with a count to check", lambda: ask(True, True, False), "together",
       "It can't be undone, so a person carries it out.")
expect("make the board nicer", lambda: ask(False, False, True), "you")
```

## Hidden checks

```python
expect("choose a colour for the board", lambda: ask(True, False, True), "together", "Nothing can check it, so you judge the result.")
expect("unclear beats everything else", lambda: ask(False, True, False), "you")
expect("neither checkable nor undoable", lambda: ask(True, False, False), "together")
```

## Solution

```python
def who_does_it(job):
    if not job["clear"]:
        return "you"
    if not job["undoable"] or not job["checkable"]:
        return "together"
    return "agent"
```

## Restored

Five of the twelve jobs go to the agent. Three go back to the crew with a question on them. The other four get a person's name beside the agent's.
