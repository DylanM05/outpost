---
id: review-a-teammates-change
title: Review a teammate's change
system: Project review
symbol: instrument
scene: tests
skills: reading-code, python-cli
inspect: unstated
---

## Briefing

A teammate added `--since` to the fieldlog command so rangers can skip old notes. It runs, and their one example printed something. Review it before it merges. The fault count isn't given.

## Objective

Each note has a `day` like `2026-12-02`. `run(args, notes)` handles one command and returns a list of note texts. Flag every line that breaks these rules, or choose **No faults** if they all hold.

- `list` returns every note's text, in order.
- `search WORD` returns the texts that contain `WORD`, ignoring case.
- `--since DAY` can go before or after the command's other arguments. It keeps only notes from `DAY` **or later**, then the command runs as usual.
- Any other command raises `ValueError`.

With the notes below, `list --since 2026-12-02` should give the rain note and the melting note. `search --since 2026-12-02 ice` should give only the melting note.

## Concept

Reviewing a change means checking it against what it promised, not just running it. Read the rules in the Objective, then try each one on paper.

- Words like **or later** and **before** decide what happens at the boundary. Check the exact day named in a rule.
- An option that takes a value, like `--since DAY`, fills two places in the argument list. Whatever handles it should leave the rest exactly as the command expects.
- Try an input the author didn't print. Their example might not reach every line.

## Hints

1. Run it. Does the second printed list match the example in the Objective?
2. Notes from the start day itself should be kept. Which comparison drops them? Then work out `args` for `search --since 2026-12-02 ice` after the `--since` lines run.
3. Line 13 needs `>=`. Line 20 leaves the day behind, so `search` looks for `2026-12-02`. It should be `args[:at] + args[at + 2:]`.

## Starter

```python
from datetime import date

NOTES = [
    {"day": "2026-12-01", "text": "Blue ice on the ridge"},
    {"day": "2026-12-02", "text": "Rain at the pier"},
    {"day": "2026-12-03", "text": "Ice melting by noon"},
]


def since(notes, day):
    first = date.fromisoformat(day)
    return [note for note in notes
            if date.fromisoformat(note["day"]) > first]


def run(args, notes):
    if "--since" in args:
        at = args.index("--since")
        notes = since(notes, args[at + 1])
        args = args[:at] + args[at + 1:]
    command, *rest = args
    if command == "list":
        return [note["text"] for note in notes]
    if command == "search":
        word = rest[0].lower()
        return [note["text"] for note in notes if word in note["text"].lower()]
    raise ValueError("unknown command: " + command)


print(run(["search", "ice"], NOTES))
print(run(["list", "--since", "2026-12-02"], NOTES))
```

## Faults

```text
12-13: Notes from the start day are dropped. "From DAY or later" needs >=.
20: The day stays in the arguments, so search looks for the date instead of the word. Remove two items: args[at + 2:].
```

## Checks

```python
notes = [
    {"day": "2026-12-01", "text": "Blue ice"},
    {"day": "2026-12-02", "text": "Rain"},
    {"day": "2026-12-03", "text": "Ice melt"},
]
expect("list since the second day", lambda: get("run")(["list", "--since", "2026-12-02"], notes), ["Rain", "Ice melt"])
expect("search with --since first", lambda: get("run")(["search", "--since", "2026-12-02", "ice"], notes), ["Ice melt"])
expect("search without --since", lambda: get("run")(["search", "ICE"], notes), ["Blue ice", "Ice melt"])
```

## Hidden checks

```python
expect("--since after the word", lambda: get("run")(["search", "ice", "--since", "2026-12-01"], notes), ["Blue ice", "Ice melt"])
expect("only the start day", lambda: get("run")(["list", "--since", "2026-12-03"], notes), ["Ice melt"])
expect("a day after every note", lambda: get("run")(["list", "--since", "2027-01-01"], notes), [])
expect("list without --since", lambda: get("run")(["list"], notes), ["Blue ice", "Rain", "Ice melt"])
expect("the notes are not changed", lambda: (get("run")(["list", "--since", "2026-12-02"], notes), len(notes))[1], 3)
```

## Solution

```python
from datetime import date

NOTES = [
    {"day": "2026-12-01", "text": "Blue ice on the ridge"},
    {"day": "2026-12-02", "text": "Rain at the pier"},
    {"day": "2026-12-03", "text": "Ice melting by noon"},
]


def since(notes, day):
    first = date.fromisoformat(day)
    return [note for note in notes
            if date.fromisoformat(note["day"]) >= first]


def run(args, notes):
    if "--since" in args:
        at = args.index("--since")
        notes = since(notes, args[at + 1])
        args = args[:at] + args[at + 2:]
    command, *rest = args
    if command == "list":
        return [note["text"] for note in notes]
    if command == "search":
        word = rest[0].lower()
        return [note["text"] for note in notes if word in note["text"].lower()]
    raise ValueError("unknown command: " + command)


print(run(["search", "ice"], NOTES))
print(run(["list", "--since", "2026-12-02"], NOTES))
```

## Restored

The change merges with both fixes. You read it against what it promised and tried an input the author hadn't.
