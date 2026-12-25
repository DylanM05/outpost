---
id: maintenance-heaviest-crate-label
title: Trace the wrong crate
system: Weather sensors
symbol: instrument
scene: tests
skills: debugging
reviewSkill: debugging
prerequisite: cold-snap
---

## Briefing

The winch crew asked for the heaviest crate and got one a child could lift. The search loop has been checked twice and looks fine.

## Objective

Fix the program so `heaviest_crate(labels)` returns the name of the heaviest crate. Each label is a name, a colon and a weight in whole kilograms, such as `"beacon:95"`. There is always at least one label. If crates tie, return the first one. Keep both functions.

```python
heaviest_crate(["beacon:95", "generator:120", "rope:8"])  # "generator"
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The wrong answer appears in `heaviest_crate`, but that doesn't mean the fault is there. Print what `read_crate` returns.
2. Look at the type of the weight. How does Python compare `"95"` with `"120"`?
3. Text is compared one character at a time. Return `int(parts[1])` from `read_crate`.

## Starter

```python
def read_crate(label):
    parts = label.split(":")
    return (parts[0], parts[1])


def heaviest_crate(labels):
    best = read_crate(labels[0])
    for label in labels:
        crate = read_crate(label)
        if crate[1] > best[1]:
            best = crate
    return best[0]


print(heaviest_crate(["beacon:95", "generator:120", "rope:8"]))
```

## Checks

```python
expect("Weights with different lengths", lambda: get("heaviest_crate")(["beacon:95", "generator:120", "rope:8"]), "generator")
expect("Weights with the same length", lambda: get("heaviest_crate")(["tent:12", "stove:31", "tools:24"]), "stove")
```

## Hidden checks

```python
expect("One crate", lambda: get("heaviest_crate")(["rope:8"]), "rope")
expect("Heaviest first", lambda: get("heaviest_crate")(["anchor:1000", "rope:9", "tent:12"]), "anchor")
expect("A tie keeps the first", lambda: get("heaviest_crate")(["north:40", "south:40", "west:7"]), "north")
```

## Solution

```python
def read_crate(label):
    parts = label.split(":")
    return (parts[0], int(parts[1]))


def heaviest_crate(labels):
    best = read_crate(labels[0])
    for label in labels:
        crate = read_crate(label)
        if crate[1] > best[1]:
            best = crate
    return best[0]
```

## Restored

The winch crew sets the brake for the right crate. The loop was never wrong. It was comparing text.
