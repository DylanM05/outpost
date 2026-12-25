---
id: choose-the-next-step
title: Choose the next step
system: Feedback line
symbol: controller
scene: tests
skills: agent-workflow, conditionals
---

## Briefing

Yesterday the crew sent the same agent the same complaint six times. Nobody wanted to give up on it after five. Ines asks for a rule that decides sooner.

## Objective

Write `next_step(attempts)`. `attempts` is a list with at least one dictionary, oldest first:

- `"brief"`: which version of the brief the agent worked from, starting at `1`.
- `"error"`: the error that was left at the end, or `None` if the check passed.

The agent is **stuck** when the last two attempts used the same brief and ended with the same error. Return the first answer that fits:

1. `"review"` if the last attempt has no error.
2. `"feedback"` if the agent isn't stuck. One attempt on its own is never stuck.
3. `"start over"` if it's stuck on brief `1`. Write a better brief and begin from a clean copy.
4. `"take over"` if it's stuck on a later brief. Do this one by hand.

## Concept

A new error usually means something moved, so more feedback can pay off. The same error twice means the last message didn't help, and a third one like it probably won't either.

Many tools can also stop an agent halfway through a turn, or take its last edits back. Use that as soon as you see it head the wrong way. You don't have to wait for it to finish.

Starting over isn't a defeat. A long conversation fills up with failed code and wrong guesses, and the agent keeps reading all of it. A fresh run with a better brief keeps what you learned and leaves the rest behind.

If a better brief gets stuck in the same way, the job may need knowledge you haven't managed to write down. Doing it by hand is then often quicker.

These numbers are the crew's choice. Choose your own, but choose them before you start. After an hour of trying, one more go always sounds reasonable.

## Hints

1. Look at the last attempt first. Only compare it with the one before when there is one.
2. `attempts[-1]` is the last attempt and `attempts[-2]` is the one before. Being stuck needs two things to match.
3. Stuck is `len(attempts) > 1 and attempts[-2]["brief"] == last["brief"] and attempts[-2]["error"] == last["error"]`. Then the brief's number decides between the last two answers.

## Starter: guided

```diff
-    stuck = before["brief"] == last["brief"] and before["error"] == last["error"]
+    # Has the new brief had its chance if the old one hit the same error?
+    stuck = before["error"] == last["error"]
```

## Starter: standard

```python
def next_step(attempts):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def step(*history):
    return get("next_step")([{"brief": brief, "error": error} for brief, error in history])

expect("the check passed", lambda: step((1, "wrong total"), (1, None)), "review")
expect("a different error", lambda: step((1, "wrong total"), (1, "missing name")), "feedback")
expect("the same error twice on brief 1", lambda: step((1, "wrong total"), (1, "wrong total")), "start over")
expect("the first try of a new brief", lambda: step((1, "wrong total"), (1, "wrong total"), (2, "wrong total")), "feedback",
       "The last two attempts used different briefs, so the agent isn't stuck yet.")
```

## Hidden checks

```python
expect("one failed attempt", lambda: step((1, "wrong total")), "feedback")
expect("passed at the first try", lambda: step((1, None)), "review")
expect("stuck on brief 2", lambda: step((1, "a"), (2, "b"), (2, "b")), "take over")
expect("stuck on brief 3", lambda: step((2, "a"), (3, "b"), (3, "b")), "take over", "Any brief after the first counts as a later one.")
expect("an old error comes back", lambda: step((1, "a"), (1, "b"), (1, "a")), "feedback", "Only the last two attempts count.")
expect("stuck earlier, moving now", lambda: step((1, "a"), (1, "a"), (1, "b")), "feedback")
```

## Solution

```python
def next_step(attempts):
    last = attempts[-1]
    if last["error"] is None:
        return "review"
    if len(attempts) == 1:
        return "feedback"
    before = attempts[-2]
    stuck = before["brief"] == last["brief"] and before["error"] == last["error"]
    if not stuck:
        return "feedback"
    if last["brief"] == 1:
        return "start over"
    return "take over"
```

## Restored

The rule goes up beside the terminal. The next stuck job gets a new brief after two tries, and the crew has the afternoon back.
