---
id: review-unfamiliar-code
title: Review unfamiliar code
system: Diff bench
symbol: equipment
scene: tests
skills: agent-review, reading-code
inspect: unstated
---

## Briefing

The agent rewrote the test sheet in a style nobody on the crew uses. Ines finds it strange and isn't sure whether to send it back. Review it against the rules before anyone decides.

## Objective

Flag only lines that break these rules. If they all hold, choose **No faults**. Each pull is an `(item, kg)` pair, and `kg` is a whole number, 0 or more.

- `grade(kg)` returns `"climb"` at 2000 or more, `"haul"` at 500 or more, and `"scrap"` below that.
- `weakest(pulls)` returns a dictionary from each item to its lowest load, with the items in alphabetical order.
- `sheet(pulls)` returns a line for each item, with the names padded to the longest name. `sheet(pulls, only="haul")` keeps just that grade. No pulls gives `[]`.
- `regraded(before, after)` returns the items that are in both lists of pulls and whose grade changed, in alphabetical order.

## Concept

A review can go wrong in two ways: you let a fault through, or you reject work that was right. The second costs another run and another review, and the new version may bring a bug the first one didn't have.

Before you flag a line, find an input that makes it give the wrong answer. If you can't find one, what you have is a question or a preference. Both are fine to raise, but they aren't faults.

A few things here may be new:

- `next(...)` takes the first item from a sequence.
- `groupby` collects neighbours that share a key, so its input has to be sorted by that key.
- `label := grade(kg)` stores a value and uses it in the same expression.
- `a.keys() & b.keys()` gives the keys that are in both dictionaries.

If the crew wants a plainer style, put that in the project notes, so the next change can follow it from the start.

## Hints

1. Take one rule at a time and try its edges by hand: 2000, 500, 0, and an empty list.
2. `sorted(pulls)` orders pairs by item, then by load. So which pull comes first in each group?
3. `default=0` covers a sheet with no pulls, and a load of 0 still reaches `"scrap"`. Every rule holds, so choose **No faults**.

## Starter

```python
"""The test sheet, rewritten."""

from itertools import groupby
from operator import itemgetter

GRADES = ((2000, "climb"), (500, "haul"), (0, "scrap"))


def grade(kg):
    return next(name for floor, name in GRADES if kg >= floor)


def weakest(pulls):
    groups = groupby(sorted(pulls), key=itemgetter(0))
    return {item: next(group)[1] for item, group in groups}


def sheet(pulls, *, only=None):
    loads = weakest(pulls)
    width = max(map(len, loads), default=0)
    return [
        f"{item:<{width}}  {kg} kg  {label}"
        for item, kg in loads.items()
        if (label := grade(kg)) and only in (None, label)
    ]


def regraded(before, after):
    old, new = weakest(before), weakest(after)
    return sorted(item for item in old.keys() & new.keys()
                  if grade(old[item]) != grade(new[item]))


PULLS = [("Old sling", 480), ("Blue rope", 2200), ("Haul line", 900), ("Blue rope", 2000)]
print(*sheet(PULLS), sep="\n")
print(sheet(PULLS, only="haul"))
print(regraded(PULLS, [("Haul line", 450), ("Blue rope", 2100)]))
```

## Faults

```text
none
```

## Checks

```python
pulls = [("Old sling", 480), ("Blue rope", 2200), ("Haul line", 900), ("Blue rope", 2000)]
expect("the grade edges", lambda: [get("grade")(kg) for kg in (2000, 1999, 500, 499, 0)], ["climb", "haul", "haul", "scrap", "scrap"])
expect("the weakest pull of each item", lambda: list(get("weakest")(pulls).items()), [("Blue rope", 2000), ("Haul line", 900), ("Old sling", 480)])
expect("one grade only", lambda: get("sheet")(pulls, only="haul"), ["Haul line  900 kg  haul"])
expect("a sheet with no pulls", lambda: get("sheet")([]), [])
```

## Hidden checks

```python
expect("names are padded", lambda: get("sheet")([("Hook", 0), ("Long rope", 500)]), ["Hook       0 kg  scrap", "Long rope  500 kg  haul"])
expect("regraded items are in both lists", lambda: get("regraded")(pulls, [("Haul line", 450), ("Blue rope", 2100), ("New rope", 10)]), ["Haul line"])
expect("nothing regraded", lambda: get("regraded")(pulls, pulls), [])
expect("the pulls are left alone", lambda: (get("weakest")(pulls), pulls[0])[1], ("Old sling", 480))
```

## Solution

```python
"""The test sheet, rewritten."""

from itertools import groupby
from operator import itemgetter

GRADES = ((2000, "climb"), (500, "haul"), (0, "scrap"))


def grade(kg):
    return next(name for floor, name in GRADES if kg >= floor)


def weakest(pulls):
    groups = groupby(sorted(pulls), key=itemgetter(0))
    return {item: next(group)[1] for item, group in groups}


def sheet(pulls, *, only=None):
    loads = weakest(pulls)
    width = max(map(len, loads), default=0)
    return [
        f"{item:<{width}}  {kg} kg  {label}"
        for item, kg in loads.items()
        if (label := grade(kg)) and only in (None, label)
    ]


def regraded(before, after):
    old, new = weakest(before), weakest(after)
    return sorted(item for item in old.keys() & new.keys()
                  if grade(old[item]) != grade(new[item]))


PULLS = [("Old sling", 480), ("Blue rope", 2200), ("Haul line", 900), ("Blue rope", 2000)]
print(*sheet(PULLS), sep="\n")
print(sheet(PULLS, only="haul"))
print(regraded(PULLS, [("Haul line", 450), ("Blue rope", 2100)]))
```

## Restored

The change goes in as it is. Ines adds a line about style to the project notes, so the crew can ask for plainer code next time.
