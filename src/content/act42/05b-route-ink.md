---
id: tunnel-route-ink
kind: code
language: python
title: Ink the rescue route
system: Search lantern
symbol: equipment
scene: plot
skills: python-canvas, python-maze
---

## Briefing

The pathfinder returns room coordinates. Connect the centers in travel order so a rescuer can follow every turn.

## Objective

Write `draw_route(canvas, path)`. For each consecutive pair of `(row, column)` cells, draw one line from the first center to the second center. Each cell is 40 pixels across. Use `fill="#ffc35b"` and `width=4`. Empty and single-cell paths draw nothing. Keep the path unchanged.

## Concept

A path with four rooms has three moves. Pair the original path with a copy starting one cell later to obtain exactly those moves. Convert both cells to pixel coordinates, remembering that x comes from the column. The color distinguishes the route from the surrounding walls.

## Setup

```text
python-canvas
```

## Hints

1. Add 20 pixels to reach the center on each axis.
2. Check where the final line ends.

## Starter: guided

```diff
-    for a, b in zip(path, path[1:]):
+    # Does the pen reach the last room?
+    for a, b in zip(path, path[1:-1]):
```

## Starter: standard

```python
def draw_route(canvas, path):
    for a, b in zip(path, path[1:]):
        pass
```

## Starter: challenge

```python

```

## Checks

```python
c = Plotter()
path = [(0,0), (0,1), (1,1), (1,2)]
get("draw_route")(c, path)
show_plot(c)
check("First step", lambda: c.lines[0] == (20,20,60,20,"#ffc35b",4))
check("Reach exit", lambda: len(c.lines) == 3 and c.lines[-1] == (60,60,100,60,"#ffc35b",4))
```

## Hidden checks

```python
c = Plotter()
get("draw_route")(c, [])
get("draw_route")(c, [(1,0)])
expect("No moves", lambda: c.lines, [])
path = [(2,1), (1,1), (1,0)]
get("draw_route")(c, path)
expect("Up then left", lambda: [line[:4] for line in c.lines], [(60,100,60,60),(60,60,20,60)])
check("Keep path", lambda: path == [(2,1), (1,1), (1,0)])
```

## Solution

```python
def draw_route(canvas, path):
    for a, b in zip(path, path[1:]):
        x1, y1 = 40 * a[1] + 20, 40 * a[0] + 20
        x2, y2 = 40 * b[1] + 20, 40 * b[0] + 20
        canvas.create_line(x1, y1, x2, y2, fill="#ffc35b", width=4)
```

## Restored

Amber ink follows the full route, including the last turn.
