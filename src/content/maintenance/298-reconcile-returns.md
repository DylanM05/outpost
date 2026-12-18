---
id: maintenance-reconcile-returns
title: Reconcile equipment returns
system: Depot
symbol: equipment
scene: tests
skills: dictionaries
reviewSkill: dictionaries
prerequisite: plan-the-restock
---

## Briefing

Two crews sometimes return the same tool. The ledger currently keeps only the last delivery, and editing it also changes the morning inventory.

## Objective

Repair `receive_returns(stock, deliveries)`. Return a new dictionary containing the starting stock plus every delivery. Each delivery is an `(item, quantity)` pair. Include new items, even when their quantity is zero. Leave the original stock unchanged.

## Concept

Compare the starting inventory with the final ledger after two deliveries of the same item.

## Hints

1. Check whether the two inventory names refer to the same dictionary.
2. Start from a copy and use the running total for each item. An unfamiliar item starts at zero.

## Starter

```python
def receive_returns(stock, deliveries):
    ledger = stock
    for item, quantity in deliveries:
        ledger[item] = quantity
    return ledger
```

## Checks

```python
expect("Combine repeated deliveries", lambda: get("receive_returns")({"lamp": 2}, [("lamp", 1), ("lamp", 3)]), {"lamp": 6})
def check_stock():
    stock = {"boots": 4}
    get("receive_returns")(stock, [("rope", 2)])
    return stock
expect("Keep the morning stock unchanged", check_stock, {"boots": 4})
```

## Hidden checks

```python
expect("Include zero counts and untouched items", lambda: get("receive_returns")({"cup": 3}, [("pail", 0)]), {"cup": 3, "pail": 0})
def separate_ledger():
    stock = {"coil": 1}
    return get("receive_returns")(stock, []) is not stock
expect("Return a separate ledger on quiet days", separate_ledger, True)
```

## Solution

```python
def receive_returns(stock, deliveries):
    ledger = stock.copy()
    for item, quantity in deliveries:
        ledger[item] = ledger.get(item, 0) + quantity
    return ledger
```

## Restored

The evening ledger includes both crews' deliveries. The morning inventory is still available for comparison.
