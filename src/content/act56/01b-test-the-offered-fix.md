---
id: test-the-offered-fix
title: Test the offered fix
system: Claim check
symbol: instrument
scene: tests
skills: agent-verification, testing
---

## Briefing

The hauling plan loses gear. When a load doesn't divide evenly into trips, the last part stays at the bottom of the ridge. The agent offers a fix and says it handles every case. There are several ways to get this fix nearly right, so write the tests that tell them apart.

## Objective

Test `trips(kg, limit)`. It returns a list with the load of each trip. Both arguments are whole numbers, `kg` is 0 or more and `limit` is above 0.

- Full trips of exactly `limit` kg come first. Whatever is left goes in one last trip.
- No trip is empty, and no trip is over the limit.
- Nothing to carry means no trips: `[]`.

The code under this text is the correct fix. Write a few `assert` lines. **Run** tries one broken version. **Submit** adds three more.

## Concept

When an agent hands you a fix, the example from your bug report probably works. Look for mistakes just beside it.

Before you read the new code closely, list the inputs that are different in kind. For a function that splits things up, that's a load that divides evenly, one that doesn't, one smaller than a single trip, and nothing at all. Write down the right answer for each one yourself. If you copy the answers from what the code returns, your tests agree with its bugs.

Compare the whole result. `len(trips(25, 10)) == 3` still passes when the last trip carries the wrong load.

## Setup

```text
python-tests
```

## Subject

```python
def trips(kg, limit):
    full = kg // limit
    left = kg % limit
    loads = [limit] * full
    if left:
        loads.append(left)
    return loads
```

## Hints

1. Work out `trips(20, 10)` by hand. Is there anything left for a last trip?
2. Now try a load that needs one part trip after the full ones, and compare the whole list.
3. A load smaller than the limit has no full trips. `trips(4, 10)` should be `[4]`.

## Starter: guided

```python
assert trips(25, 10) == [10, 10, 5]
# Check a load that divides evenly.
# Check a load smaller than one trip.
```

## Starter: standard

```python
# Write the right answer for each kind of load yourself.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "if left:", "if True:", "Version 1 adds a last trip even when nothing is left. Try a load that divides evenly.")
```

## Hidden checks

```python
caught(2, "if left:", "if left and full:", "Version 2 forgets a load that's smaller than one trip.")
caught(3, "loads.append(left)", "loads.append(limit)", "Version 3 sends the last trip out with a full load. Compare the whole list, for a load that doesn't divide evenly.")
caught(4, "loads.append(left)", "loads.insert(0, left)", "Version 4 sends the part trip first. Compare the whole list, for a load with full trips and some left over.")
```

## Solution

```python
assert trips(25, 10) == [10, 10, 5]
assert trips(20, 10) == [10, 10]
assert trips(4, 10) == [4]
assert trips(0, 10) == []
```

## Restored

The fix goes in with its tests beside it. If the next agent to touch the hauling plan breaks a rule, it will hear about it.
