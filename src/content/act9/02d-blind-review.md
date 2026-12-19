---
id: blind-review
title: Blind review
system: Review bench
symbol: controller
scene: tests
skills: debugging, reading-code
inspect: unstated
---

## Briefing

In Review the PR, the crew gave you a list of faults. This time four functions have arrived for review with no list. Check each one against the rules below.

## Objective

Flag only lines that break these rules. If they all hold, choose **No faults**.

- `latest(readings)` returns the whole reading with the largest `at` value. There is at least one reading and the times are distinct.
- `dedupe(ids)` returns each number once, in the order it first appeared.
- `windows(values, size)` returns every group of `size` consecutive values, moving one place at a time. With `[1, 2, 3]` and size `2`, expect `[[1, 2], [2, 3]]`. Size is positive.
- `can_open_vault(user)` returns `True` exactly when the user's role is `"admin"`. Verification does not change access. A missing role means no access.

## Concept

Look for a small example that proves a rule is broken. Unfamiliar code can still be right. For example, `dict.fromkeys(ids)` makes a dictionary with one key per distinct ID. Python keeps the keys in the order they first appeared. Calling `list` on the dictionary gives you those keys.

Use **Run** to see a few results. The examples only cover some inputs, so try tracing others by hand.

## Hints

1. Try a list just long enough for one group. Then consider two people with the same role but different verification status.
2. The stopping value of `range` is left out. In the vault rule, either side of `or` can grant access.
3. On line 10 use `range(len(values) - size + 1)`. On line 14 return just `user.get("role") == "admin"`.

## Starter

```python
def latest(readings):
    return sorted(readings, key=lambda r: r["at"])[-1]


def dedupe(ids):
    return list(dict.fromkeys(ids))


def windows(values, size):
    return [values[i:i + size] for i in range(len(values) - size)]


def can_open_vault(user):
    return user.get("role") == "admin" or user.get("verified")


print(dedupe([2, 1, 2]))
print(windows([1, 2, 3], 2))
print(can_open_vault({"role": "guest", "verified": True}))
```

## Faults

```text
10: Misses the last window. range needs len(values) - size + 1.
14: Any verified user gets in. Being verified isn't the same as being an admin.
```

## Checks

```python
expect("windows", lambda: get("windows")([1, 2, 3], 2), [[1, 2], [2, 3]])
expect("verified guest refused", lambda: get("can_open_vault")({"role": "guest", "verified": True}), False)
expect("order", lambda: get("dedupe")([2, 1, 2]), [2, 1])
expect("latest", lambda: get("latest")([{"at": 1}, {"at": 3}, {"at": 2}]), {"at": 3})
```

## Hidden checks

```python
expect("one whole group", lambda: get("windows")([4, 5], 2), [[4, 5]])
expect("too short", lambda: get("windows")([1], 2), [])
expect("one at a time", lambda: get("windows")([5, 6], 1), [[5], [6]])
expect("admin without verification", lambda: get("can_open_vault")({"role": "admin", "verified": False}), True)
expect("missing role", lambda: get("can_open_vault")({}), False)
```

## Solution

```python
def latest(readings):
    return sorted(readings, key=lambda r: r["at"])[-1]


def dedupe(ids):
    return list(dict.fromkeys(ids))


def windows(values, size):
    return [values[i:i + size] for i in range(len(values) - size + 1)]


def can_open_vault(user):
    return user.get("role") == "admin"


print(dedupe([2, 1, 2]))
print(windows([1, 2, 3], 2))
print(can_open_vault({"role": "guest", "verified": True}))
```

## Restored

The crew sees every group of readings, and only admins can open the vault.
