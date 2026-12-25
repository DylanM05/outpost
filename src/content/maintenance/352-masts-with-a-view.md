---
id: maintenance-masts-with-a-view
title: Count the clear masts
system: Survey desk
symbol: controller
scene: tests
skills: complexity
reviewSkill: complexity
prerequisite: biggest-climb
---

## Briefing

A lamp on a mast can be seen from the shore only if no mast between it and the shore is as tall or taller. The survey desk needs to know how many lamps are worth lighting.

## Objective

Write `count_clear(heights)`. `heights` lists the masts in a line, and the shore is past the end of the list. Return how many masts are taller than every mast after them. The last mast always counts. An empty list gives `0`.

```python
count_clear([9, 4, 7, 7, 3])  # 3: the 9, the second 7 and the 3
```

Your code may read at most three heights for every mast in the list. The hidden test uses 1,000 masts, so it allows 3,000 reads.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Checking every later mast for each mast is too slow. Which end of the line lets you remember just one number?
2. Walk from the shore back toward the start, and remember the tallest mast so far.
3. A mast counts when it is taller than the tallest so far. For steps `i` from 0, `heights[len(heights) - 1 - i]` walks backward.

## Starter

```python
```

## Checks

```python
HINT = "Walk back from the shore and remember only the tallest mast so far."
expect("count_clear([9, 4, 7, 7, 3])", lambda: get("count_clear")([9, 4, 7, 7, 3]), 3)
line = tracked([10, 9, 8, 7, 6, 5, 4, 3])
expect_within("8 masts, each lower than the last", lambda: get("count_clear")(line), 8, line, 24, HINT)
```

## Hidden checks

```python
expect("No masts", lambda: get("count_clear")([]), 0)
expect("One mast", lambda: get("count_clear")([6]), 1)
expect("All the same height", lambda: get("count_clear")([5, 5, 5]), 1)
expect("A short mast hides behind a taller one", lambda: get("count_clear")([3, 1, 2]), 2)
ridge = tracked(list(range(1000, 0, -1)))
expect_within("1,000 masts", lambda: get("count_clear")(ridge), 1000, ridge, 3000, HINT)
```

## Solution

```python
def count_clear(heights):
    if len(heights) == 0:
        return 0
    tallest = heights[len(heights) - 1]
    count = 1
    for i in range(1, len(heights)):
        height = heights[len(heights) - 1 - i]
        if height > tallest:
            count += 1
            tallest = height
    return count
```

## Restored

The crew lights only the lamps the shore can see, and saves the rest of the oil.
