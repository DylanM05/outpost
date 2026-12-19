---
id: prove-the-loading-order
title: Prove the loading order
system: Sample sorter
symbol: instrument
scene: tests
skills: testing, sorting
---

## Briefing

The loaders need the heavy crates first. The lab still needs the original packing list to check what arrived.

## Objective

Test `loading_order(crates)`. Each crate is a pair `(label, weight)`. Expect a new list, heaviest first. When weights match, labels go in alphabetical order. Check that the original list stays unchanged.

**Run** tries one broken version. **Submit** adds two more.

## Concept

Use `==` to compare two lists of tuples. They match only if the same pairs appear in the same order.

To check what happened to the original list, save a copy first. Here the lighter crate starts at the front, so sorting the original would move it.

```python
crates = [("rope", 5), ("tools", 20)]
before = list(crates)
ordered = loading_order(crates)
assert crates == before
```

Writing `before = crates` would give the same list two names. If the order changed, both names would show the new order.

## Setup

```text
python-tests
```

## Subject

```python
def loading_key(crate):
    label = crate[0]
    weight = crate[1]
    return (-weight, label)


def loading_order(crates):
    return sorted(crates, key=loading_key)
```

## Hints

1. Put a light crate first. Write out the list you expect to get back, with the heavy crate first.
2. Try `[("tools", 20), ("seed", 20)]`. Which label comes first in the alphabet?
3. Use the copy in the lesson and add `assert ordered == [("tools", 20), ("rope", 5)]` to check the result too.

## Starter: guided

```python
assert loading_order([("rope", 5)]) == [("rope", 5)]
# Try two crates with different weights and a tie.
# Check that the original list is unchanged.
```

## Starter: standard

```python
# Try two crates with different weights and a tie.
# Check that the original list is unchanged.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "return (-weight, label)", "return (weight, label)", "Version 1 puts the wrong crates first.")
```

## Hidden checks

```python
caught(2, "return (-weight, label)", "return -weight", "Version 2 gets crates of equal weight in the wrong order. Try two of them, listed out of alphabetical order.")
caught(3, "return sorted(crates, key=loading_key)", "if not isinstance(crates, list):\n        return sorted(crates, key=loading_key)\n    crates.sort(key=loading_key)\n    return crates", "Version 3 changes the list you hand it. Keep a copy and check it afterwards.")
```

## Solution

```python
crates = [("rope", 5), ("water", 30)]
before = list(crates)
assert loading_order(crates) == [("water", 30), ("rope", 5)]
assert loading_order([("tools", 20), ("seed", 20)]) == [("seed", 20), ("tools", 20)]
assert crates == before
```

## Restored

The loaders stack the heavy crates at the bottom. The lab checks off the original list as the crates come off the plane.
