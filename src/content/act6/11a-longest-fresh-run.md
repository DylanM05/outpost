---
id: longest-fresh-run
title: Longest fresh run
system: Survey backlog
symbol: instrument
scene: work
skills: hashing, complexity
---

## Briefing

The survey crew left three requests on the desk. Each one says what they need and how much data they have. None of them says how to do it, so that part is up to you.

First request: a drone logs the code of each beacon it hears. When a code comes round again, the drone has circled back. The crew wants to know the longest stretch it flew without hearing any beacon twice.

## Objective

Write `longest_fresh_run(codes)`. `codes` is a list of beacon codes in the order they were heard. Return the length of the longest unbroken stretch of the list in which no code appears twice. Return `0` for an empty list.

```python
longest_fresh_run(["K", "R", "K", "T", "M"])  # 4, from R, K, T, M
longest_fresh_run(["K", "K", "K"])            # 1
```

A full log has 2,000 codes. Your function may read items from `codes` at most 10,000 times on a log that size. Shorter logs get the same allowance: five reads per code. Don't change the list.

## Concept

When nobody names the method, start with the size of the job.

1. Describe the simplest answer that works, even if it's slow. Here, that means starting at every code and walking forward until one repeats.
2. Count its work on the full log. If 2,000 starts each walk hundreds of steps, that's close to a million reads.
3. Compare that with the limit. Five reads per code only leaves room for a few trips through the list, however long the stretches are.

Now look for the waste. Work a small example by hand with the slow method. What do you learn on one walk, throw away, and then find out again on the next? A faster method usually keeps that instead.

Say the cost out loud too, as you would in an interview. "I check every start, so the work grows with the square of the list" is a good first sentence. The next one is how you'd do better.

## Hints

1. Write out `K R T K M`. You've just walked `K R T` and met `K` again. What do you already know about `R T K` before you read any further?
2. Keep one stretch and move its two ends. The right end takes in the next code. When that code is already inside, move the left end forward until it isn't.
3. A set can hold the codes inside the stretch. For each `code`, run `while code in inside:` to remove `codes[left]` and add 1 to `left`. Then add `code` and compare `len(inside)` with the best so far.

## Starter: guided

```python
def longest_fresh_run(codes):
    # The answers are right. How often does this read the same code again?
    best = 0
    for start in range(len(codes)):
        seen = set()
        for i in range(start, len(codes)):
            code = codes[i]
            if code in seen:
                break
            seen.add(code)
        best = max(best, len(seen))
    return best
```

## Starter: standard

```python
def longest_fresh_run(codes):
    return 0
```

## Starter: challenge

```python
```

## Checks

```python
expect("a stretch in the middle of the log", lambda: get("longest_fresh_run")(["K", "R", "K", "T", "M"]), 4)
expect("the same beacon all day", lambda: get("longest_fresh_run")(["K", "K", "K"]), 1)
expect("two codes repeat in turn", lambda: get("longest_fresh_run")(["A", "B", "B", "A"]), 2)

loops = tracked([f"B{i % 120}" for i in range(400)])
expect_within(
    "longest_fresh_run(400 codes)",
    lambda: get("longest_fresh_run")(loops),
    120,
    loops,
    2000,
    "Look for codes you read again without learning anything new.",
)
```

## Hidden checks

```python
expect("an empty log", lambda: get("longest_fresh_run")([]), 0)
expect("every code is new", lambda: get("longest_fresh_run")(["A", "B", "C", "D"]), 4)
expect("the best stretch comes last", lambda: get("longest_fresh_run")(["A", "A", "B", "A", "C", "D", "E"]), 5)

expect("a repeat right after itself", lambda: get("longest_fresh_run")(["A", "B", "C", "C", "A", "D"]), 3, "After C C, the stretch can only start at the second C.")

def _leaves_log_alone():
    log = ["A", "B", "A"]
    get("longest_fresh_run")(log)
    return log
expect("the log is unchanged", _leaves_log_alone, ["A", "B", "A"])

full = tracked([f"B{i % 500}" for i in range(1990)] + ["B0"] * 10)
expect_within(
    "longest_fresh_run(2,000 codes)",
    lambda: get("longest_fresh_run")(full),
    500,
    full,
    10000,
    "Look for codes you read again without learning anything new.",
)
```

## Solution

```python
def longest_fresh_run(codes):
    inside = set()
    left = 0
    best = 0
    for code in codes:
        while code in inside:
            inside.remove(codes[left])
            left += 1
        inside.add(code)
        best = max(best, len(inside))
    return best
```

## Restored

The crew marks the longest fresh stretch on the ridge map. It covers ground no drone has flown twice, so that's where they'll put the next beacon. The method has a name, by the way: a **sliding window** whose size changes as it moves.

## Explain

The solution has a `while` loop inside a `for` loop. Why does its work still grow in step with the length of the log, and not with its square?

Model answer: The left end only moves forward. Over the whole run it can pass each code once at most, so all the `while` steps together add up to no more than the length of the log. Each code enters the stretch once and leaves once at most, which is O(n).

1. A `while` loop is always cheaper than a second `for` loop.
   Why not: A `while` loop can run any number of times. What matters is the total number of steps.
2. The set makes the stretch shorter each time.
   Why not: The stretch grows and shrinks. The set only makes it quick to ask whether a code is inside.
3. (correct) The left end never moves back, so all the inner steps together pass each code once at most.
4. The inner loop stops after one step.
   Why not: It can take many steps at once, for example when the repeated code is near the right end.
