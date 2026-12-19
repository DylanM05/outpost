---
id: prove-the-duplicate-check
title: Prove the duplicate check
system: Index vault
symbol: instrument
scene: tests
skills: testing, hashing
---

## Briefing

The vault checker must catch a repeated marker code before a full batch is accepted.

## Objective

Write `assert` tests for `has_duplicate`. It returns `True` when any code appears more than once and `False` when every code is different.

Use **Run** to check your tests on the working code. **Submit** tries all three hidden broken versions. Catch each one.

## Concept

Start with two matching codes. What if another code comes between them? What if the last code is the first repeat? Try lists where the answer should be `False` too. The shortest one is `[]`.

## Setup

```text
python-tests
```

## Subject

```python
def has_duplicate(codes):
    seen = set()
    for code in codes:
        if code in seen:
            return True
        seen.add(code)
    return False
```

## Hints

1. Try `[10, 20, 10, 30]`. The two copies of `10` are apart.
2. Make the last two codes equal.
3. An empty list has no repeats. Try `assert has_duplicate([]) == False`.

## Starter

```python
# Test has_duplicate here.
```

## Starter: standard

```python
# Test has_duplicate here.
```

## Starter: challenge

```python
```

## Checks

```python
# The built-in checks run first; broken versions are hidden.
```

## Hidden checks

```python
caught(1, "    seen = set()\n    for code in codes:\n        if code in seen:\n            return True\n        seen.add(code)\n    return False", "    codes = list(codes)\n    for i in range(1, len(codes)):\n        if codes[i] == codes[i - 1]:\n            return True\n    return False", "Version 1 only notices a repeat when the two codes sit side by side.")
caught(2, "for code in codes:", "for code in list(codes)[:-1]:", "Version 2 misses a repeat at the very end of the list.")
caught(3, "    return False", "    return not seen", "Version 3 is wrong about an empty list.")
```

## Solution

```python
assert has_duplicate([10, 20, 10, 30]) == True
assert has_duplicate([10, 20, 30, 30]) == True
assert has_duplicate([]) == False
assert has_duplicate([10, 20, 30]) == False
```

## Restored

The checker catches repeats before the batch reaches the vault.
