---
id: tunnel-cell-center
kind: code
language: python
title: Locate the center of a cell
system: Tile press
symbol: equipment
scene: tests
skills: python-canvas
---

## Briefing

The rescue beacon is assigned a row and column. The plotter wants an x and y coordinate in pixels.

## Objective

Write `center(cell)` for a zero-based `(row, column)` pair. Each square is 40 pixels across. Return the center as an `(x, y)` tuple. For example, the top left cell has center `(20, 20)`.

## Concept

Rows increase down the page while columns increase to the right. The left edge of column 2 is at pixel 80. Add half a tile to reach its center. Remember the graph and the display use opposite coordinate orders.

## Hints

1. Use the column to calculate x.
2. Use the row to calculate y.

## Starter: guided

```diff
-    return (40 * col + 20, 40 * row + 20)
+    # Which coordinate grows across a row?
+    return (40 * row + 20, 40 * col + 20)
```

## Starter: standard

```python
def center(cell):
    row, col = cell
    return (0, 0)
```

## Starter: challenge

```python

```

## Checks

```python
expect("Origin", lambda: get("center")((0, 0)), (20, 20))
expect("Three across, one down", lambda: get("center")((1, 3)), (140, 60))
```

## Hidden checks

```python
expect("Last cell", lambda: get("center")((5, 7)), (300, 220))
expect("One across", lambda: get("center")((0, 1)), (60, 20))
```

## Solution

```python
def center(cell):
    row, col = cell
    return (40 * col + 20, 40 * row + 20)
```

## Restored

The beacon sits in the middle of its assigned tile.
