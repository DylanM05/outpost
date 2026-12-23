---
id: ab-ztest
title: Run a two-proportion A/B hypothesis test with p-values
system: Experiment bay
symbol: equipment
scene: tests
skills: applied-statistics
---

## Briefing

Variant B converted 135/1000 visitors while Variant A converted 100/1000. Is that lift of 3.5 percentage points real, or just coin-flip noise? A **two-proportion Z-test** gives a two-sided **p-value**, which you compare with a threshold such as `alpha = 0.05`.

## Concept

Two groups can have the same conversion rate difference and very different sample sizes. The standard error accounts for how much evidence supports that difference.

The p-value answers one question. If the variants really converted equally, how often would chance alone produce a gap at least this large? It is not the probability that B is better. A large p-value does not prove the variants are equal either.

Choose the sample size before you start. Checking every day and stopping at the first p-value below 0.05 produces far more false wins than 5%. The test also relies on a normal approximation, so avoid it when a group has only a handful of wins or losses.

## Objective

Write `ab_proportion_test(wins_a, n_a, wins_b, n_b, alpha=0.05)` returning the result dictionary below.

Given control `(wins_a, n_a)` and treatment `(wins_b, n_b)` (require `n_a > 0`, `n_b > 0`, `0 <= wins_a <= n_a`, `0 <= wins_b <= n_b`, else raise `ValueError`):
- Conversion rates: `p_a = wins_a / n_a`, `p_b = wins_b / n_b`, `lift = p_b - p_a`.
- Pooled proportion under `H_0`: `pooled = (wins_a + wins_b) / (n_a + n_b)`.
- Pooled standard error: `se = sqrt(pooled × (1 - pooled) × (1/n_a + 1/n_b))`.
- If `se == 0`: `z = 0.0`, `p_value = 1.0`.
- Else: `z = (p_b - p_a) / se`, and the two-sided p-value is `p_value = math.erfc(abs(z) / math.sqrt(2.0))`!
- Return:
  `{"rate_a": round(p_a, 4), "rate_b": round(p_b, 4), "lift": round(lift, 4), "z": round(z, 4), "p_value": round(p_value, 6), "significant": p_value < alpha}`.

## Hints

1. Python's standard library `math.erfc(abs(z) / math.sqrt(2.0))` gives the two-tailed p-value for a standard normal curve, with no external libraries.

## Starter: guided

```diff
-        "lift": round(lift, 4),
+        # Which variant is the baseline when measuring lift?
+        "lift": round(-lift, 4),
```

## Starter: standard

```python
import math


def ab_proportion_test(wins_a, n_a, wins_b, n_b, alpha=0.05):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def _sig():
    res = get("ab_proportion_test")(100, 1000, 140, 1000, alpha=0.05)
    return (res["rate_a"], res["rate_b"], res["lift"], res["significant"], res["p_value"] < 0.01)
expect("detects statistically significant lift", _sig, (0.1, 0.14, 0.04, True, True))

def _noise():
    res = get("ab_proportion_test")(50, 500, 54, 500, alpha=0.05)
    return (res["significant"], res["p_value"] > 0.5)
expect("does not flag small sample noise as significant", _noise, (False, True))
```

## Hidden checks

```python
expect("handles zero variance (0 wins in both arms) cleanly", lambda: get("ab_proportion_test")(0, 100, 0, 100)["p_value"], 1.0)
def _bad():
    try:
        get("ab_proportion_test")(110, 100, 10, 100)
        return False
    except ValueError:
        return True
expect("rejects wins > n", _bad, True)
def _invalid_counts(args):
    try:
        get("ab_proportion_test")(*args)
    except ValueError:
        return True
    return False
for args in [(0, 0, 1, 2), (1, 2, 0, 0), (-1, 2, 1, 2), (1, 2, -1, 2), (1, 2, 3, 2)]:
    check(f"invalid sample counts {args}", lambda: _invalid_counts(args))
```

## Solution

```python
import math


def ab_proportion_test(wins_a, n_a, wins_b, n_b, alpha=0.05):
    if n_a <= 0 or n_b <= 0 or not (0 <= wins_a <= n_a) or not (0 <= wins_b <= n_b):
        raise ValueError("invalid trial or win counts")
    pa = wins_a / n_a
    pb = wins_b / n_b
    lift = pb - pa
    p_pool = (wins_a + wins_b) / (n_a + n_b)
    se = math.sqrt(p_pool * (1.0 - p_pool) * (1.0 / n_a + 1.0 / n_b))
    if se == 0.0:
        z = 0.0
        p_val = 1.0
    else:
        z = lift / se
        p_val = math.erfc(abs(z) / math.sqrt(2.0))
    return {
        "rate_a": round(pa, 4),
        "rate_b": round(pb, 4),
        "lift": round(lift, 4),
        "z": round(z, 4),
        "p_value": round(p_val, 6),
        "significant": p_val < alpha,
    }
```

## Restored

The experiment bay now reports how surprising each difference would be if the variants were equal.
