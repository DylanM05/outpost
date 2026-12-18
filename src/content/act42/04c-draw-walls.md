---
id: tunnel-draw-walls
kind: code
language: python
title: Leave the passages open
system: Tunnel cutter
symbol: controller
scene: plot
skills: python-canvas, python-maze
---

## Briefing

The first printed map looks like a checkerboard. The plotter drew a wall even where the crew had already cut a passage.

## Objective

Write `draw_walls(canvas, maze)`. The rectangular passage dictionary maps each `(row, column)` to a set of connected side neighbors. Draw each closed cell edge exactly once, including the full outside perimeter. Leave shared passages open. Use one 40-pixel line per edge with `fill="#c5dfd9"` and `width=2`. The top left grid corner is at pixel (0, 0). Stroke order and direction are free.

## Concept

An interior edge belongs to two cells. Give each cell responsibility for its top and left walls. Only the last row also draws bottom boundaries, and only the last column draws right boundaries. Test membership in the current set of exits to identify an open passage. Test the full dictionary to identify whether a neighboring cell exists at all.

## Setup

```text
python-canvas
```

## Hints

1. A north wall is absent if the northern neighbor belongs to the exits set.
2. Look outside the dictionary for the bottom and right perimeter.

## Starter: guided

```diff
-        if (r, c - 1) not in exits:
+        # Can two adjacent rooms have a closed wall between them?
+        if (r, c - 1) not in maze:
```

## Starter: standard

```python
def draw_walls(canvas, maze):
    for (r, c), exits in maze.items():
        x, y = 40 * c, 40 * r
        # Draw just the closed edges.
```

## Starter: challenge

```python

```

## Checks

```python
def wall_set(maze):
    wanted = set()
    for (r, c), exits in maze.items():
        x, y = c * 40, r * 40
        for other, edge in [
            ((r-1,c), ((x,y),(x+40,y))),
            ((r,c-1), ((x,y),(x,y+40))),
            ((r+1,c), ((x,y+40),(x+40,y+40))),
            ((r,c+1), ((x+40,y),(x+40,y+40))),
        ]:
            if other not in exits:
                wanted.add(edge)
    return wanted

def walls_ok(lines, maze):
    edges = [tuple(sorted((row[:2], row[2:4]))) for row in lines]
    return len(set(edges)) == len(edges) and set(edges) == wall_set(maze) and all(row[4:] == ("#c5dfd9", 2) for row in lines)
c = Plotter()
maze = {(0,0): {(1,0)}, (1,0): {(0,0), (1,1)}, (1,1): {(1,0), (0,1)}, (0,1): {(1,1)}}
get("draw_walls")(c, maze)
show_plot(c)
check("Open bottom passage", lambda: ((40,40),(40,80)) not in [tuple(sorted((v[:2],v[2:4]))) for v in c.lines])
check("Closed upper wall", lambda: walls_ok(c.lines, maze), "One interior wall and eight outer edges should remain.")
```

## Hidden checks

```python
m = {(r,c): set() for r in range(3) for c in range(5)}
screen = Plotter()
get("draw_walls")(screen, m)
check("All closed", lambda: walls_ok(screen.lines, m), "Keep each wall exactly once.")
```

## Solution

```python
def draw_walls(canvas, maze):
    def wall(x1, y1, x2, y2):
        canvas.create_line(x1, y1, x2, y2, fill="#c5dfd9", width=2)

    for (r, c), exits in maze.items():
        x, y = c * 40, r * 40
        if (r - 1, c) not in exits:
            wall(x, y, x + 40, y)
        if (r, c - 1) not in exits:
            wall(x, y, x, y + 40)
        if (r + 1, c) not in maze:
            wall(x, y + 40, x + 40, y + 40)
        if (r, c + 1) not in maze:
            wall(x + 40, y, x + 40, y + 40)
```

## Restored

The printed map shows one continuous corridor with a single dividing wall.
