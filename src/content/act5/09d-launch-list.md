---
id: launch-list
title: Number the launch list
system: Fleet control
symbol: controller
scene: tests
skills: loops, lists
---

## Briefing

The morning report is ready, but the pad crew works from a numbered list. They call out "number two, clear", and nobody wants to count lines by hand. The afternoon shift carries on from the morning's last number.

## Objective

Write `launch_list(plates, first=1)`. `plates` is a list of name plates, like the one `report()` returns. Return a new list with a number, a period and a space in front of each plate. The first plate gets the number `first`, and each one after it gets the next number.

```python
launch_list(["Hawk (50 km/h, 90 min)", "Kite (40 km/h, 90 min)"])
# ["1. Hawk (50 km/h, 90 min)", "2. Kite (40 km/h, 90 min)"]

launch_list(["Mule (30 km/h, 90 min)"], first=3)
# ["3. Mule (30 km/h, 90 min)"]
```

Use `enumerate` in your answer. Leave the original list unchanged.

## Concept

Sometimes a loop needs each item **and** its position. You've done that with `range(len(...))`:

```python
crates = ["fuel", "rope", "seed"]
for i in range(len(crates)):
    print(i, crates[i])
```

`enumerate` gives you both at once, so you don't have to look the item up:

```python
for i, crate in enumerate(crates):
    print(i, crate)
# 0 fuel
# 1 rope
# 2 seed
```

Each pass gives a pair, the count and the item. The two names before `in` unpack it, as they do with `.items()` on a dictionary.

The count starts at 0, like a position. For numbers people will read, give it another start:

```python
for number, crate in enumerate(crates, start=1):
    print(number, crate)
# 1 fuel
# 2 rope
# 3 seed
```

`start` only changes the count. The loop still begins with the first item.

You'll see `enumerate` often in other people's Python. Use it when you need the item and its number. If you only need the items, a plain `for` loop is enough.

## Hints

1. Each new line needs a number and a plate. `enumerate` can give you both in one loop.
2. Loop with `for number, plate in enumerate(plates, start=...)`. What should the count start at?
3. Start with an empty list, loop over `enumerate(plates, start=first)`, and append `f"{number}. {plate}"` each time.

## Starter: guided

```diff
-    for number, plate in enumerate(plates, start=first):
+    # What number does enumerate give the first plate?
+    for number, plate in enumerate(plates):
```

## Starter: standard

```python
def launch_list(plates, first=1):
    # Return the plates with a number in front of each one.
    return []
```

## Starter: challenge

```python
```

## Checks

```python
expect(
    "launch_list(two plates)",
    lambda: get("launch_list")(["Hawk (50 km/h, 90 min)", "Kite (40 km/h, 90 min)"]),
    ["1. Hawk (50 km/h, 90 min)", "2. Kite (40 km/h, 90 min)"],
    "Tell enumerate where to start counting.",
)
check("Uses enumerate", lambda: uses("enumerate"), "Let enumerate count for you.")
```

## Hidden checks

```python
expect("launch_list(two plates, first=3)", lambda: get("launch_list")(["Mule", "Wren"], first=3), ["3. Mule", "4. Wren"])
expect("launch_list([])", lambda: get("launch_list")([]), [])
expect("The same plate twice", lambda: get("launch_list")(["Kite", "Wren", "Kite"]), ["1. Kite", "2. Wren", "3. Kite"])
morning = ["Hawk", "Kite"]
check("Leaves the plates unchanged", lambda: (get("launch_list")(morning), morning)[1] == ["Hawk", "Kite"], "Build a new list instead of changing the one you're given.")
```

## Solution

```python
def launch_list(plates, first=1):
    numbered = []
    for number, plate in enumerate(plates, start=first):
        numbered.append(f"{number}. {plate}")
    return numbered


print(launch_list(["Hawk (50 km/h, 90 min)", "Kite (40 km/h, 90 min)"]))
print(launch_list(["Mule (30 km/h, 90 min)"], first=3))
```

## Restored

"Number two, clear." Kite lifts off. The afternoon shift picks up at number three, and nobody has counted a line by hand.
