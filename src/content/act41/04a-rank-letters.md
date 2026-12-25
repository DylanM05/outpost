---
id: logbook-rank-letters
kind: code
language: python
title: Break ties on the printout
system: Print desk
symbol: controller
scene: tests
skills: python-text, sorting
---

## Briefing

The cabinet order changes every time the librarian rearranges the notes. Equally common letters need a predictable order.

## Objective

Write `rank_letters(rows)`. Return a new list of `(letter, count)` pairs ordered by decreasing count and, for ties, increasing Python string order. Leave the input list untouched. Letters are already lowercase.

## Concept

A sort key can be a tuple. Python compares the first elements and only consults the next elements when the earlier ones tie. To put larger counts first while keeping letters in ascending order, use the negative count as the first key. The built-in `sorted` returns a new list.

For the crates in the survey office, you wrote a named key function with `def`. A `lambda` is a short way to write a function that only returns one expression. These two sort the same way:

```python
def by_letter(row):
    return row[0]

sorted(rows, key=by_letter)
sorted(rows, key=lambda row: row[0])
```

The name before the colon is the parameter. The expression after it is the return value. Either form works here.

## Hints

1. Read count from index 1 of each pair.
2. Use the actual letter for the second key.
3. The key function returns `(-row[1], row[0])`. Pass it to `sorted` with `key=`.

## Starter: guided

```diff
-    return sorted(rows, key=lambda row: (-row[1], row[0]))
+    # What decides the order when two counts match?
+    return sorted(rows, key=lambda row: -row[1])
```

## Starter: standard

```python
def rank_letters(rows):
    return list(rows)
```

## Starter: challenge

```python

```

## Checks

```python
expect("Most common first", lambda: get("rank_letters")([("a", 2), ("z", 5)]), [('z', 5), ('a', 2)])
expect("Tie", lambda: get("rank_letters")([("z", 3), ("a", 3)]), [('a', 3), ('z', 3)])
```

## Hidden checks

```python
rows = [("é", 2), ("r", 4), ("c", 2)]
expect("Mixed rows", lambda: get("rank_letters")(rows), [("r", 4), ("c", 2), ("é", 2)])
check("Input intact", lambda: rows == [("é", 2), ("r", 4), ("c", 2)])
expect("Empty listing", lambda: get("rank_letters")([]), [])
```

## Solution

```python
def rank_letters(rows):
    return sorted(rows, key=lambda row: (-row[1], row[0]))
```

## Restored

Tied rows keep the same order across editions.
