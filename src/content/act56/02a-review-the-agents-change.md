---
id: review-the-agents-change
title: Review the agent's change
system: Diff bench
symbol: equipment
scene: tests
skills: agent-review, reading-code
inspect: unstated
---

## Briefing

The agent wrote a new module that reads the full test log. The code is tidy, every function has a docstring and the example prints a sensible sheet. The note with it says "Handles bad rows and supports sorting both ways." Check that against what the crew asked for.

## Objective

Flag the lines that break these rules, then repair them. The fault count isn't given.

- `read_log(text)` returns one dictionary for each row of the log. A load that isn't a whole number raises a `ValueError` whose message includes the item's name.
- `latest(rows)` keeps the row with the latest `day` for each item. Rows can arrive in any order, and an item is pulled at most once a day. Days look like `2026-12-03`.
- `ranked(rows)` returns the rows with the weakest first. `ranked(rows, strongest_first=True)` returns them with the strongest first.
- `sheet(text, strongest_first=False)` returns a line for each item's latest pull, in ranked order.

## Concept

Generated code is usually tidy, so a tidy look tells you little. Three kinds of mistake are easy to read past.

- **An assumption nobody agreed to.** Look for what the code takes for granted about its input: the order, the units, no gaps, no repeats. Compare it with the rules.
- **A name that doesn't exist.** A model can produce an argument or method that sounds right and isn't in the library. Python only complains when that line runs, so look up the ones you don't know and run every branch.
- **A swallowed error.** `except` followed by `continue`, `pass` or an empty result can hide a problem from everyone. Ask who finds out when it happens.

Start from the rules and find the lines that keep each one. If you only read from top to bottom, it's easy to follow the author's reasoning and miss what it skipped.

## Hints

1. The example has tidy rows in day order and never asks for the strongest first. Try the inputs it leaves out.
2. What does `latest` do when an older row comes after a newer one? What happens to a row whose load is `"n/a"`? Which arguments does `sorted` accept?
3. Raise a `ValueError` with the item's name in place of `continue`. Compare the days before you replace a row in `latest`. The argument for `sorted` is `reverse=True`.

## Starter

```python
"""Read the test log and print the latest pull of each item."""

import csv
import io

EXAMPLE = """item,day,load
Blue rope,2026-12-01,2200
Old sling,2026-12-01,480
Blue rope,2026-12-03,2150
"""


def read_log(text):
    """Return a dictionary for each row, with the load as a number."""
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        item = row["item"].strip()
        try:
            load = int(row["load"])
        except ValueError:
            continue
        rows.append({"item": item, "day": row["day"], "load": load})
    return rows


def latest(rows):
    """Keep the latest row for each item."""
    found = {}
    for row in rows:
        found[row["item"]] = row
    return list(found.values())


def ranked(rows, strongest_first=False):
    """Sort the rows by the load that broke each item."""
    if strongest_first:
        return sorted(rows, key=lambda row: row["load"], descending=True)
    return sorted(rows, key=lambda row: row["load"])


def sheet(text, strongest_first=False):
    """Return the lines of the printed sheet."""
    lines = []
    for row in ranked(latest(read_log(text)), strongest_first):
        lines.append(f"{row['item']}: {row['load']} kg on {row['day']}")
    return lines


for line in sheet(EXAMPLE):
    print(line)
```

## Faults

```text
18-21: A bad load disappears without a word. The rule asks for a ValueError that names the item.
30: This assumes the rows arrive in day order. Compare the days before replacing a row.
37: sorted has no descending argument, so this line raises a TypeError the first time anyone uses it. The real one is reverse=True.
```

## Checks

```python
def row(item, day, load):
    return {"item": item, "day": day, "load": load}

def complaint(text):
    try:
        return str(get("read_log")(text))
    except ValueError as error:
        return "ValueError: " + str(error)

def names(text, item):
    message = complaint(text)
    return message.startswith("ValueError: ") and item in message

expect("the example sheet", lambda: get("sheet")("item,day,load\nRope,2026-12-01,900\nSling,2026-12-01,480\n"),
       ["Sling: 480 kg on 2026-12-01", "Rope: 900 kg on 2026-12-01"])
expect("an older row arrives last", lambda: get("latest")([row("Rope", "2026-12-03", 800), row("Rope", "2026-12-01", 900)]),
       [row("Rope", "2026-12-03", 800)])
expect("strongest first", lambda: [r["load"] for r in get("ranked")([row("A", "2026-12-01", 5), row("B", "2026-12-01", 9)], strongest_first=True)], [9, 5])
check("a bad load names its item", lambda: names("item,day,load\nRope,2026-12-01,900\nOld sling,2026-12-01,n/a\n", "Old sling"),
      "A load of n/a should raise a ValueError with Old sling in the message.")
```

## Hidden checks

```python
expect("rows in day order", lambda: get("latest")([row("Rope", "2026-12-01", 900), row("Rope", "2026-12-03", 800)]), [row("Rope", "2026-12-03", 800)])
expect("three days, newest in the middle", lambda: get("latest")([row("Rope", "2026-11-30", 1), row("Rope", "2026-12-02", 2), row("Rope", "2026-12-01", 3)]),
       [row("Rope", "2026-12-02", 2)])
expect("two items stay apart", lambda: len(get("latest")([row("Rope", "2026-12-01", 1), row("Sling", "2026-12-01", 2)])), 2)
expect("the sheet, strongest first", lambda: get("sheet")("item,day,load\nSling,2026-12-01,480\nRope,2026-12-01,900\n", strongest_first=True),
       ["Rope: 900 kg on 2026-12-01", "Sling: 480 kg on 2026-12-01"])
check("an empty load names its item", lambda: names("item,day,load\nHook,2026-12-01,\n", "Hook"), "An empty load isn't a whole number either.")
expect("a log with no rows", lambda: get("sheet")("item,day,load\n"), [])
```

## Solution

```python
"""Read the test log and print the latest pull of each item."""

import csv
import io

EXAMPLE = """item,day,load
Blue rope,2026-12-01,2200
Old sling,2026-12-01,480
Blue rope,2026-12-03,2150
"""


def read_log(text):
    """Return a dictionary for each row, with the load as a number."""
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        item = row["item"].strip()
        try:
            load = int(row["load"])
        except ValueError:
            raise ValueError(f"{item}: {row['load']!r} is not a whole number")
        rows.append({"item": item, "day": row["day"], "load": load})
    return rows


def latest(rows):
    """Keep the latest row for each item."""
    found = {}
    for row in rows:
        if row["item"] not in found or row["day"] > found[row["item"]]["day"]:
            found[row["item"]] = row
    return list(found.values())


def ranked(rows, strongest_first=False):
    """Sort the rows by the load that broke each item."""
    if strongest_first:
        return sorted(rows, key=lambda row: row["load"], reverse=True)
    return sorted(rows, key=lambda row: row["load"])


def sheet(text, strongest_first=False):
    """Return the lines of the printed sheet."""
    lines = []
    for row in ranked(latest(read_log(text)), strongest_first):
        lines.append(f"{row['item']}: {row['load']} kg on {row['day']}")
    return lines


for line in sheet(EXAMPLE):
    print(line)
```

## Restored

The repaired module stops on its first real log and names an old sling with no load. The version before it would have left that sling off the sheet, and nobody would have known.
