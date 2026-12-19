---
id: spot-the-scope-creep
title: Spot the scope creep
system: Drafting table
symbol: instrument
scene: tests
skills: architecture, shortest-paths
---

## Briefing

The valley has five days to launch alerts. Sign-in is mandatory and depends on a database. The crew also wants themes. Work out which promises fit the deadline, including the work each promise depends on.

## Objective

Write `plan_mvp(features, budget_days)`.

- `features` is a list of dicts: `{"id": str, "days": int, "value": int, "required": bool, "needs": [str, ...]}`.
- Rules:
  1. Start with every feature where `required == True`, plus **all** of their transitive dependencies (`needs`). Raise `ValueError` if any dependency ID doesn't exist.
  2. If the total `days` of this required set exceeds `budget_days`, raise `ValueError("required scope exceeds budget")`.
  3. Among remaining optional features whose dependencies are **already** in the selected set (or satisfied iteratively), pick optional features to fit `remaining_days`: greedily evaluate candidates in descending order of `(value / days, value, -days)` (breaking remaining ties by `id` ascending) — repeating until no more unselected feature has all its dependencies met and fits within `remaining_days`.
  4. Return `{"selected": sorted(selected_ids), "total_days": total_days, "total_value": total_value}`.

```python
plan_mvp([
    {"id": "db", "days": 2, "value": 5, "required": False, "needs": []},
    {"id": "auth", "days": 2, "value": 10, "required": True, "needs": ["db"]},
    {"id": "alerts", "days": 1, "value": 8, "required": False, "needs": ["auth"]},
    {"id": "themes", "days": 3, "value": 2, "required": False, "needs": []},
], budget_days=5)
# {"selected": ["alerts", "auth", "db"], "total_days": 5, "total_value": 23}
```

## Concept

Start with the required features. Follow each dependency until you have all the work needed to ship them. A set lets two features share one database without paying for it twice.

Now spend the days left over. Each choice changes both the remaining time and which features are available. Rebuild the candidate list after each pick. The rule here favours value per day. It can miss the best overall combination, unlike the cargo planner that compares alternatives.

## Hints

1. Index features in `by_id = {f["id"]: f for f in features}` and validate every `dep in by_id`.
2. Use a stack/queue starting from all `required` feature IDs to expand all transitive `needs` into `selected`.
3. Check `total_days > budget_days` -> raise `ValueError`.
4. Loop while any unselected feature has `all(d in selected for d in f["needs"])` and `f["days"] <= remaining`: pick the best by `(-f["value"] / f["days"], -f["value"], f["days"], f["id"])`, add it to `selected`, and subtract its `days` from `remaining`.

## Starter: guided

```diff
-            and f["days"] <= remaining
+            # Use the time left after the work already selected.
+            and f["days"] <= budget_days
```

## Starter: standard

```python
def plan_mvp(features, budget_days):
    return {"selected": [], "total_days": 0, "total_value": 0}
```

## Starter: challenge

```python
```

## Checks

```python
feats = [
    {"id": "db", "days": 2, "value": 5, "required": False, "needs": []},
    {"id": "auth", "days": 2, "value": 10, "required": True, "needs": ["db"]},
    {"id": "alerts", "days": 1, "value": 8, "required": False, "needs": ["auth"]},
    {"id": "themes", "days": 3, "value": 2, "required": False, "needs": []},
]
expect(
    "pulls in transitive dependency db for required auth, then adds alerts within 5 days",
    lambda: get("plan_mvp")(feats, 5),
    {"selected": ["alerts", "auth", "db"], "total_days": 5, "total_value": 23},
)

def _raises(fn):
    try:
        fn()
        return False
    except ValueError:
        return True

check(
    "raises ValueError when required scope (including transitive needs) exceeds budget",
    lambda: _raises(lambda: get("plan_mvp")(feats, 3)),
)
```

## Hidden checks

```python
chained = [
    {"id": "a", "days": 1, "value": 5, "required": False, "needs": []},
    {"id": "b", "days": 1, "value": 20, "required": False, "needs": ["a"]},
    {"id": "c", "days": 2, "value": 6, "required": False, "needs": []},
]
expect(
    "unlocking 'a' enables high-value 'b' on next pass",
    lambda: get("plan_mvp")(chained, 2),
    {"selected": ["a", "b"], "total_days": 2, "total_value": 25},
)
check("unknown dependency raises ValueError", lambda: _raises(lambda: get("plan_mvp")([{"id": "x", "days": 1, "value": 1, "required": True, "needs": ["missing"]}], 5)))
expect("empty features returns empty plan", lambda: get("plan_mvp")([], 10), {"selected": [], "total_days": 0, "total_value": 0})
expect("required features fit exactly", lambda: get("plan_mvp")(feats, 4), {"selected": ["auth", "db"], "total_days": 4, "total_value": 15})
```

## Solution

```python
def plan_mvp(features, budget_days):
    by_id = {f["id"]: f for f in features}
    for f in features:
        for dep in f.get("needs", []):
            if dep not in by_id:
                raise ValueError(f"unknown dependency: {dep}")

    selected = set()
    stack = [f["id"] for f in features if f.get("required")]
    while stack:
        fid = stack.pop()
        if fid in selected:
            continue
        selected.add(fid)
        for dep in by_id[fid].get("needs", []):
            stack.append(dep)

    total_days = sum(by_id[fid]["days"] for fid in selected)
    if total_days > budget_days:
        raise ValueError("required scope exceeds budget")

    while True:
        remaining = budget_days - total_days
        candidates = [
            f
            for fid, f in by_id.items()
            if fid not in selected
            and f["days"] <= remaining
            and all(dep in selected for dep in f.get("needs", []))
        ]
        if not candidates:
            break
        best = min(
            candidates,
            key=lambda f: (-f["value"] / f["days"], -f["value"], f["days"], f["id"]),
        )
        selected.add(best["id"])
        total_days += best["days"]

    total_value = sum(by_id[fid]["value"] for fid in selected)
    return {
        "selected": sorted(selected),
        "total_days": total_days,
        "total_value": total_value,
    }
```

## Restored

The drafting table surfaces hidden transitive dependencies and impossible deadlines before a single line is written.
