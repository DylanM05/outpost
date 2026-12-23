---
id: judge-your-own-run
title: Judge your own run
system: Your own project
symbol: equipment
scene: tests
skills: agent-workflow, agent-review
---

## Briefing

Your agent says it has finished, or your time ran out. Either way you have something to look at. Write down what you found before you decide what to do with it.

## Objective

Run the job from your plan. Read the whole diff, run the check and try your own case. Then fill in `run`:

- `"claim"`: what the agent said it did.
- `"may_change"`: the list from your plan.
- `"changed"`: every file the agent changed. The Lesson shows how to list them all.
- `"check_passed"`: `True` or `False`, from running the check yourself.
- `"by_hand_passed"`: `True` or `False`, from trying your own case.
- `"found"`: something you noticed in the diff that the agent didn't tell you, or what you looked for and didn't find.
- `"minutes"`: a dictionary with your own minutes for `"brief"`, `"review"` and `"rework"`.
- `"decision"`: `"accept"`, `"send back"` or `"discard"`.
- `"next_time"`: one thing you'd do differently, and why.

Then write `outside(run)`. It returns the files in `"changed"` that no entry in `"may_change"` covers, in the same order. An entry covers a file with the same path, and every file in a folder with that name. `"app"` and `"app/"` both cover `"app/dates.py"`, and neither covers `"apple.py"`.

Any of the three decisions is a good result if it fits what you found. Outpost can't see your project, so it only checks that your record agrees with itself. This exercise doesn't count as evidence for any skill.

## Concept

List the changes with two commands, using the starting hash from your plan:

```bash
git diff --name-only 4f2a91c
git status --short -uall
```

The first shows every tracked file that differs from where you started, even if the agent made commits. The second adds new files that Git isn't tracking yet, marked `??`. `git diff` leaves those out, so open each one yourself.

A real run is messier than practice. The agent may ask you something, stop halfway or do more than you wanted. The questions stay the same:

- Does the diff do the job, and only the job?
- What did you see for yourself, and what did you only read in its message?
- Did it save you time once you count the brief, the review and the rework?

Try explaining the change aloud, line by line. Where you get stuck, ask the agent why it did that, and check the answer against the code. You can also give the diff and your plan to a second, fresh session and ask what's wrong. Treat what it says as claims too.

If the check fails, your own case fails or files changed outside the limits, don't accept the change yet. Send it back with the evidence, fix it yourself or throw it away. If you put things right, record how it stands afterwards.

One run doesn't tell you whether agents suit your work. Keep the record, try a few similar jobs and compare them. The same brief can go differently tomorrow.

## Hints

1. Fill in the facts first: the two Git commands from the Lesson, then the check, then your own case. Leave the decision until last.
2. For each changed file, ask whether any entry covers it. `path == entry` finds the file itself. For a folder, look at how the path starts, slash included.
3. `path.startswith(entry.rstrip("/") + "/")` is `True` for a file inside the folder. Keep the files for which no entry matches.

## Starter

```python
run = {
    "claim": "",
    "may_change": [],
    "changed": [],
    "check_passed": None,    # True or False
    "by_hand_passed": None,  # True or False
    "found": "",
    "minutes": {"brief": 0, "review": 0, "rework": 0},
    "decision": "",          # "accept", "send back" or "discard"
    "next_time": "",
}


def outside(run):
    found = []
    for path in run["changed"]:
        covered = False
        for entry in run["may_change"]:
            # When does this entry cover the path?
            pass
        if not covered:
            found.append(path)
    return found
```

## Checks

```python
def record(name):
    return get("run").get(name)

def words(name, least):
    value = record(name)
    return isinstance(value, str) and len(value.split()) >= least

def names(value):
    return isinstance(value, list) and all(isinstance(path, str) and path.strip() for path in value)

def beyond(changed, may_change):
    return get("outside")({"changed": list(changed), "may_change": list(may_change)})

expect("a file inside the limits", lambda: beyond(["app/dates.py"], ["app/dates.py"]), [])
expect("a file outside the limits", lambda: beyond(["app/dates.py", "README.md"], ["app/dates.py"]), ["README.md"])
expect("a folder covers its files", lambda: beyond(["app/dates.py", "apple.py"], ["app"]), ["apple.py"], "Compare with the folder's name and a slash.")
check("You wrote down the claim", lambda: words("claim", 3), "What did the agent's last message say?")
check("Both file lists are filled in", lambda: names(record("may_change")) and len(record("may_change")) > 0 and names(record("changed")),
      "Use lists of paths in quotes. changed may be empty if the agent changed nothing.")
check("You ran the check and your own case", lambda: type(record("check_passed")) is bool and type(record("by_hand_passed")) is bool, "Use True or False, without quotes.")
check("You wrote down what you found", lambda: words("found", 4), "Name something in the diff, or what you looked for.")

def minutes():
    spent = record("minutes")
    return isinstance(spent, dict) and all(type(spent.get(part)) in (int, float) and spent[part] >= 0 for part in ("brief", "review", "rework")) and spent["review"] > 0

check("Your own minutes are counted", minutes, "Give a number for brief, review and rework. Reading the diff took some time, so review is more than 0.")
check("You made a decision", lambda: record("decision") in ("accept", "send back", "discard"), 'Choose "accept", "send back" or "discard".')
check("The decision fits what you found",
      lambda: record("decision") != "accept" or (record("check_passed") is True and record("by_hand_passed") is True and record("changed") and beyond(record("changed"), record("may_change")) == []),
      "You accepted a change that failed a check, changed nothing or went outside its limits. Put it right first, or choose another decision.")
check("You have something to try next time", lambda: words("next_time", 5), "One thing you'd do differently, and why.")
```

## Hidden checks

```python
expect("a slash after the folder's name", lambda: beyond(["app/dates.py"], ["app/"]), [])
expect("a file deep inside a folder", lambda: beyond(["app/tools/dates.py"], ["app"]), [])
expect("several files keep their order", lambda: beyond(["z.py", "app/a.py", "b.py"], ["app"]), ["z.py", "b.py"])
expect("several allowed paths", lambda: beyond(["tests/test_dates.py", "README.md", "app/a.py"], ["app", "tests"]), ["README.md"], "Look at every entry in may_change before you decide.")
expect("nothing changed", lambda: beyond([], ["app"]), [])
expect("a folder with the same name somewhere else", lambda: beyond(["old/app/dates.py"], ["app"]), ["old/app/dates.py"])
```

## Solution

```python
# An example. Yours will be about your own project.
run = {
    "claim": "Empty rows are skipped and all tests pass.",
    "may_change": ["notes/export.py", "tests"],
    "changed": ["notes/export.py", "tests/test_export.py", "README.md"],
    "check_passed": True,
    "by_hand_passed": True,
    "found": "It rewrote a paragraph of the README and didn't mention it.",
    "minutes": {"brief": 8, "review": 6, "rework": 0},
    "decision": "send back",
    "next_time": "Name the README in the limits, because it changed without a reason.",
}


def outside(run):
    found = []
    for path in run["changed"]:
        covered = False
        for entry in run["may_change"]:
            if path == entry or path.startswith(entry.rstrip("/") + "/"):
                covered = True
        if not covered:
            found.append(path)
    return found
```

## Restored

Your first run off the ridge is on record: what the agent said, what you saw and what you decided. Keep the record next to your project and add the next one below it.
