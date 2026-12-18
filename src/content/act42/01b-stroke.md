---
id: tunnel-stroke
kind: code
language: python
title: Draw a survey line
system: Plotter calibration
symbol: instrument
scene: plot
skills: python-canvas
---

## Briefing

The plotter must distinguish cool tunnel walls from the amber escape route. Use a single operation for both.

## Objective

Write `stroke(canvas, a, b, route)`. Each endpoint is a pixel pair `(x, y)`. Draw exactly one `canvas.create_line(x1, y1, x2, y2, fill=color, width=size)` from a to b. Use `"#c5dfd9"` and width 2 for a wall, `"#ffc35b"` and width 4 for a route. Run your code and step through the strokes in the survey plotter.

## Concept

Canvas coordinates start at the top left. Moving right increases x and moving down increases y. Python can unpack two values with `x, y = point`. Tk accepts two endpoints followed by named options for stroke color and width. The survey plotter records that same operation for inspection here.

## Setup

```text
python-canvas
```

## Hints

1. Choose both color and width from the route flag.
2. The amber route needs the thicker line.

## Starter: guided

```diff
-    width = 4 if route else 2
+    # Which stroke has to stand out?
+    width = 2 if route else 2
```

## Starter: standard

```python
def stroke(canvas, a, b, route):
    x1, y1 = a
    x2, y2 = b
```

## Starter: challenge

```python

```

## Checks

```python
c = Plotter()
get("stroke")(c, (40, 40), (240, 40), False)
get("stroke")(c, (60, 60), (60, 180), True)
show_plot(c)
check("Horizontal wall", lambda: c.lines[0] == (40, 40, 240, 40, "#c5dfd9", 2))
check("Vertical route", lambda: c.lines[1] == (60, 60, 60, 180, "#ffc35b", 4))
```

## Hidden checks

```python
c = Plotter()
get("stroke")(c, (240, 180), (80, 100), True)
expect("Reverse diagonal", lambda: c.lines, [(240, 180, 80, 100, "#ffc35b", 4)])
```

## Solution

```python
def stroke(canvas, a, b, route):
    x1, y1 = a
    x2, y2 = b
    color = "#ffc35b" if route else "#c5dfd9"
    width = 4 if route else 2
    canvas.create_line(x1, y1, x2, y2, fill=color, width=width)
```

## Restored

The crew can distinguish the escape route from the walls.
