---
id: wind-curry
kind: code
language: python
title: Stage an alarm rule
system: Threshold dial
symbol: equipment
scene: tests
skills: functional, python-wrappers
---

## Briefing

The safety team supplies a three-argument rule. Let each operator lock in one parameter at a time.

## Objective

Write `curry3(rule)`. Return a callable that can be used as `curry3(rule)(a)(b)(c)` and produces `rule(a, b, c)`. Wait until all three arguments are supplied before calling rule. A partially configured stage must work more than once.

## Concept

The outer adapter receives the original function. Its result accepts the first argument and returns another function. Repeat for the remaining arguments. Each nested definition can refer to all earlier arguments in its enclosing scopes.

## Hints

1. Use three nested functions inside curry3 or three nested lambdas.
2. Preserve the exact argument order even when the operation is not symmetric.

## Starter: guided

```diff
-                return rule(a, b, c)
+                # Which argument did the operator set second?
+                return rule(a, c, b)
```

## Starter: standard

```python
def curry3(rule):
    def first(a):
        pass
    return first
```

## Starter: challenge

```python

```

## Checks

```python
expect("Total", lambda: get("curry3")(lambda x,y,z:x+y+z)(1)(2)(3), 6)
expect("Ordered rule", lambda: get("curry3")(lambda a,b,c:(a,b,c))("W")(9)(7), ('W', 9, 7))
```

## Hidden checks

```python
calls = []
def tag(x,y,z):
    calls.append((x,y,z))
    return x+y+z
station = get("curry3")(tag)("N")
early, late = station("1"), station("2")
expect("Deferred rule",lambda: list(calls),[])
expect("Reuse partial configuration",lambda: (early("a"),late("b"),early("c")),("N1a","N2b","N1c"))
expect("Three calls",lambda:len(calls),3)
```

## Solution

```python
def curry3(rule):
    def first(a):
        def second(b):
            def third(c):
                return rule(a, b, c)
            return third
        return second
    return first
```

## Restored

Operators can preconfigure a station once and create independent alarm rules.
