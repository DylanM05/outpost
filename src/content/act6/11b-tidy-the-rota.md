---
id: tidy-the-rota
title: Tidy the rota
system: Survey backlog
symbol: instrument
scene: work
skills: sorting, complexity
---

## Briefing

Second request: every crew member wrote down when they were in the listening hut. The slips came back in a pile, in no order, and many of them overlap. The crew wants one short list of the times when somebody was there.

## Objective

Write `covered(shifts)`. `shifts` is a list of `(start, end)` tuples in whole minutes, in any order, with `start < end`. Return a list of `(start, end)` tuples that covers exactly the same time.

- Shifts that overlap become one. So do shifts that touch, such as `(10, 20)` and `(20, 30)`.
- Shifts with a gap between them stay apart, even if the gap is one minute.
- List the result from earliest to latest. Leave `shifts` as you found it.

```python
covered([(50, 60), (0, 20), (15, 30)])  # [(0, 30), (50, 60)]
covered([])                             # []
```

A season has 1,200 slips. Your function may compare times with `<`, `<=`, `>` or `>=` at most 50,000 times on a season. For the smaller pile you see on Run, 200 slips, the limit is 6,000. Comparisons made by `sorted`, `min` and `max` count.

## Concept

Try the method from the last request. Describe the simple answer, count its work, and compare it with the limit.

Comparing every slip with every other slip takes about 1,200 × 1,200 comparisons, or 1.4 million. The limit is 50,000, about 40 for each slip. So you can't afford to look at the whole pile again for each slip, but you can afford much more than one look.

It also helps to know the price of tools you already have. Halving 1,200 again and again reaches 1 after about 10 steps. Any method that does about 10 steps per slip fits this limit easily.

Then ask what makes the problem hard. Pick up one slip from the pile. Which others could touch it? If the answer is "any of them", ask what you could do to the pile first so that the answer becomes "only the next one".

## Hints

1. Lay the example slips on a table. How would you arrange them by hand before you started joining any?
2. In order of start time, a slip can only join the last stretch you've built or begin a new one.
3. Loop over `sorted(shifts)`. If `start <= result[-1][1]`, replace the last entry with `(result[-1][0], max(result[-1][1], end))`. Otherwise append `(start, end)`.

## Starter: guided

```python
def covered(shifts):
    # The answers are right. How many slips does each round look at?
    left = list(shifts)
    result = []
    while left:
        start, end = left.pop()
        joined = True
        while joined:
            joined = False
            for other in left:
                if other[0] <= end and start <= other[1]:
                    start = min(start, other[0])
                    end = max(end, other[1])
                    left.remove(other)
                    joined = True
                    break
        place = 0
        while place < len(result) and result[place][0] < start:
            place += 1
        result.insert(place, (start, end))
    return result
```

## Starter: standard

```python
def covered(shifts):
    return []
```

## Starter: challenge

```python
```

## Checks

```python
expect("overlapping slips become one", lambda: get("covered")([(50, 60), (0, 20), (15, 30)]), [(0, 30), (50, 60)])
expect("touching slips become one", lambda: get("covered")([(20, 30), (10, 20)]), [(10, 30)])
expect("a one-minute gap stays", lambda: get("covered")([(0, 9), (10, 20)]), [(0, 9), (10, 20)])

def _pile(count):
    # Pairs of overlapping slips with gaps between them, shuffled the same way every time.
    slips = []
    for i in range(count // 2):
        slips += [(i * 10, i * 10 + 5), (i * 10 + 3, i * 10 + 8)]
    order = sorted(range(len(slips)), key=lambda i: (i * 7919) % 10007)
    times = compared([t for i in order for t in slips[i]])
    return list(zip(times[::2], times[1::2])), [(i * 10, i * 10 + 8) for i in range(count // 2)]

week, week_covered = _pile(200)
expect_comparisons(
    "covered(200 slips)",
    lambda: get("covered")(week),
    week_covered,
    200,
    6000,
    "What could you do to the pile first, so each slip needs only one neighbour?",
)
```

## Hidden checks

```python
expect("no slips", lambda: get("covered")([]), [])
expect("a short slip inside a long one", lambda: get("covered")([(0, 100), (10, 20), (90, 95)]), [(0, 100)],
       "The slip that starts last doesn't always end last.")
expect("a chain of overlaps", lambda: get("covered")([(4, 8), (0, 5), (7, 12), (20, 21)]), [(0, 12), (20, 21)])
expect("the same slip twice", lambda: get("covered")([(3, 6), (3, 6)]), [(3, 6)])

def _leaves_pile_alone():
    pile = [(50, 60), (0, 20), (15, 30)]
    get("covered")(pile)
    return pile
expect("the pile is unchanged", _leaves_pile_alone, [(50, 60), (0, 20), (15, 30)], "Work on a new list. list.sort() changes the one you were given.")

season, season_covered = _pile(1200)
expect_comparisons(
    "covered(1,200 slips)",
    lambda: get("covered")(season),
    season_covered,
    1200,
    50000,
    "What could you do to the pile first, so each slip needs only one neighbour?",
)
```

## Solution

```python
def covered(shifts):
    result = []
    for start, end in sorted(shifts):
        if result and start <= result[-1][1]:
            result[-1] = (result[-1][0], max(result[-1][1], end))
        else:
            result.append((start, end))
    return result
```

## Restored

The pile of slips becomes a short list with three gaps in it. The crew fills those hours first. In interviews this problem is called **merging intervals**, and calendars and booking systems use it all day.

## Explain

What does the cost of this solution mostly come from, and how does it grow?

Model answer: Sorting costs the most, about n log n comparisons. After that, one pass compares each slip with the last stretch only, which is n steps. The larger part decides, so the whole job is O(n log n).

1. (correct) From sorting. The single pass afterwards adds much less, so it's O(n log n).
2. From the pass that joins slips, which is O(n²).
   Why not: Each slip is compared with one stretch, the last one built, so the pass is O(n).
3. From building the result list, which is O(n²).
   Why not: Adding to the end of a list, or replacing its last item, doesn't get slower as the list grows.
