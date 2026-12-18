---
id: tunnel-cell-walls
kind: code
language: python
title: Outline one tunnel cell
system: Tile press
symbol: equipment
scene: plot
skills: python-canvas
---

## Briefing

The tile press cuts a square of rock. Draw the perimeter first, before the cutter starts opening passages.

## Objective

Write `outline(canvas, cell)`. Draw the four edges of the specified `(row, column)` cell as 40-pixel wall segments. Start at the top left and move clockwise, one line per side. Use `fill="#c5dfd9"` and `width=2` for each line.

## Concept

A square has four corners but the pen visits five positions because it returns to its starting point. A list of corners followed by the starting corner makes the last segment as simple as the others. `zip(points, points[1:])` pairs each point with its successor.

## Setup

```text
python-canvas
```

## Hints

1. The top left corner is at column times 40 and row times 40.
2. Close the last edge by returning to the starting corner.

## Starter: guided

```diff
-    points = [(x, y), (x+40, y), (x+40, y+40), (x, y+40), (x, y)]
+    # Where does the pen go after the lower left corner?
+    points = [(x, y), (x+40, y), (x+40, y+40), (x, y+40)]
```

## Starter: standard

```python
def outline(canvas, cell):
    row, col = cell
    x, y = col * 40, row * 40
```

## Starter: challenge

```python

```

## Checks

```python
c = Plotter()
get("outline")(c, (2, 3))
show_plot(c)
check("Start at the top left", lambda: c.lines[0][:4] == (120, 80, 160, 80))
check("Close the square", lambda: len(c.lines) == 4 and c.lines[-1][:4] == (120, 120, 120, 80))
```

## Hidden checks

```python
c = Plotter()
get("outline")(c, (0, 1))
expect("All four edges", lambda: [line[:4] for line in c.lines], [(40,0,80,0),(80,0,80,40),(80,40,40,40),(40,40,40,0)])
check("Wall pen", lambda: all(line[4:] == ("#c5dfd9", 2) for line in c.lines))
```

## Solution

```python
def outline(canvas, cell):
    row, col = cell
    x, y = col * 40, row * 40
    points = [(x, y), (x+40, y), (x+40, y+40), (x, y+40), (x, y)]
    for a, b in zip(points, points[1:]):
        canvas.create_line(*a, *b, fill="#c5dfd9", width=2)
```

## Restored

The first complete tile appears in the plotter.
