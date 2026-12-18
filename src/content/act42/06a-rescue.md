---
id: tunnel-rescue
kind: code
language: python
title: Plot a way through the ice
system: Evacuation chart
symbol: controller
scene: plot
skills: python-canvas, python-maze, recursion, graphs
assessment: true
---

## Briefing

The survey team has one portable screen and a seed number from the last radio call. Build a desktop program that reconstructs the maze and draws the route to the exit.

## Objective

Keep the helpers and the desktop entry point. Implement the four unfinished functions.

1. `carve(rows, cols, seed)` returns a dictionary mapping each cell to its set of side neighbors. Generate a connected tree with two-way passages, no cycles and one entry for every cell. Dimensions range from 1 to 6 rows and 1 to 8 columns. Use a local seeded random generator. The same inputs must repeat, and different seeds must give varied maps.
2. `solve(maze, here, goal, seen)` recursively searches linked rooms in sorted order. Mark new visits in seen. Return the first simple route as a list including both endpoints. Return an empty list for an already visited start or an unreachable goal.
3. `draw_walls(canvas, maze)` draws every closed edge exactly once, including all outer edges. Use one 40-pixel line per edge, `fill="#c5dfd9"` and `width=2`.
4. `draw_route(canvas, path)` draws one line between each consecutive pair of cell centers in travel order, `fill="#ffc35b"` and `width=4`. Keep inputs intact. A cell `(row, col)` has center `(40 * col + 20, 40 * row + 20)`.

The supplied launcher draws a 6 by 8 map from the top left to the bottom right. After passing, download your submission from the Dossier and run `python3 tunnel-rescue.py 7` on a computer with Tkinter. Close the window and try another integer seed.

## Concept

The generator and the solver both explore a graph, but they use different edges. Cutters may visit any untouched side neighbor. Rescuers may only follow an actual passage. Keep separate visited sets. A display bug is easier to isolate when drawing uses the same dictionary and path the tests inspect.

## Setup

```text
python-canvas
```

## Hints

1. Carve a passage only when entering a new room.
2. Mark the current room before exploring any link back to its parent.
3. Draw each north and west wall, then finish the bottom and right perimeter.

## Starter

```python
import random


def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]


def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}


def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)


def make_window(tk):
    root = tk.Tk()
    root.title("Ice tunnels")
    canvas = tk.Canvas(root, width=320, height=240, bg="#162d32")
    canvas.pack()
    return root, canvas


def carve(rows, cols, seed):
    return blank(rows, cols)


def solve(maze, here, goal, seen):
    return []


def draw_walls(canvas, maze):
    pass


def draw_route(canvas, path):
    pass


def launch(tk, seed):
    root, canvas = make_window(tk)
    maze = carve(6, 8, seed)
    path = solve(maze, (0, 0), (5, 7), set())
    draw_walls(canvas, maze)
    draw_route(canvas, path)
    root.mainloop()


if __name__ == "__main__":
    import tkinter as tk
    import sys
    launch(tk, int(sys.argv[1]) if len(sys.argv) > 1 else 7)
```

## Checks

```python
def tree(m, rows, cols):
    cells = {(r, c) for r in range(rows) for c in range(cols)}
    if set(m) != cells or any(not isinstance(v, set) for v in m.values()):
        return False
    if sum(map(len, m.values())) != 2 * (len(cells) - 1):
        return False
    seen, stack = set(), [(0, 0)]
    while stack:
        a = stack.pop()
        if a in seen:
            continue
        seen.add(a)
        for b in m[a]:
            if b not in cells or a not in m[b] or abs(a[0]-b[0]) + abs(a[1]-b[1]) != 1:
                return False
            stack.append(b)
    return seen == cells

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

def path_ok(m, path, start, goal):
    return (isinstance(path, list) and bool(path) and path[0] == start and path[-1] == goal
            and len(set(path)) == len(path) and all(b in m[a] for a,b in zip(path, path[1:])))

def ink(path):
    centers = [(40*c+20, 40*r+20) for r, c in path]
    return [(*a, *b, "#ffc35b", 4) for a,b in zip(centers, centers[1:])]

m = get("carve")(6, 8, 7)
check("One connected maze", lambda: tree(m, 6, 8), "Reach all 48 rooms through 47 two-way passages.")
path = get("solve")(m, (0,0), (5,7), set())
check("Reach the far corner", lambda: path_ok(m, path, (0,0), (5,7)), "Follow only open passages, with no repeated rooms.")
canvas = Plotter()
get("draw_walls")(canvas, m)
check("Closed walls only", lambda: walls_ok(canvas.lines, m), "Keep the full perimeter and every closed interior edge once.")
cut = len(canvas.lines)
get("draw_route")(canvas, path)
check("Route follows centers", lambda: bool(path) and canvas.lines[cut:] == ink(path), "Draw each move in order from center to center.")
show_plot(canvas)
```

## Hidden checks

```python
a, b, c, d = (0,0), (0,1), (1,0), (1,1)
maze = {a: {b, c}, b: {a}, c: {a, d}, d: {c}}
expect_recursive("Backtrack", "solve", (maze, a, d, set()), [a, c, d])
expect("No route", lambda: get("solve")({a:set(), b:set()}, a, b, set()), [])
expect("Visited", lambda: get("solve")(maze, a, d, {a}), [])
expect("Single room", lambda: get("solve")({a:set()}, a, a, set()), [a])
check("Same seed", lambda: get("carve")(6,8,7) == m)
samples = [get("carve")(3, 5, i) for i in range(6)]
check("Varied seeds", lambda: all(tree(v,3,5) for v in samples) and any(v != samples[0] for v in samples))
check("Narrow maze", lambda: tree(get("carve")(5,1,23), 5, 1) and tree(get("carve")(1,1,23), 1, 1))
small = Plotter()
get("draw_walls")(small, maze)
check("Small walls", lambda: walls_ok(small.lines, maze))
c = Plotter()
get("draw_route")(c, [])
get("draw_route")(c, [a])
check("No phantom step", lambda: not c.lines)

class Window:
    def title(self, text): pass
    def mainloop(self): self.started = True

class Toolkit:
    def Tk(self):
        self.window = Window()
        return self.window

    def Canvas(self, parent, **options):
        self.canvas = Plotter()
        self.canvas.pack = lambda: None
        self.options = options
        return self.canvas

tk = Toolkit()
get("launch")(tk, 7)
check("Desktop launch", lambda: tk.window.started and tk.options["width"] == 320 and tk.options["height"] == 240 and tk.canvas.lines == canvas.lines, "Keep the launcher connected to your four functions.")
```

## Solution

```python
import random


def neighbors(cell, rows, cols):
    r, c = cell
    choices = [(r-1, c), (r, c+1), (r+1, c), (r, c-1)]
    return [(i, j) for i, j in choices if 0 <= i < rows and 0 <= j < cols]


def blank(rows, cols):
    return {(r, c): set() for r in range(rows) for c in range(cols)}


def connect(maze, a, b):
    maze[a].add(b)
    maze[b].add(a)


def make_window(tk):
    root = tk.Tk()
    root.title("Ice tunnels")
    canvas = tk.Canvas(root, width=320, height=240, bg="#162d32")
    canvas.pack()
    return root, canvas


def carve(rows, cols, seed):
    rng = random.Random(seed)
    maze = blank(rows, cols)
    stack = [(0, 0)]
    seen = {(0, 0)}
    while stack:
        here = stack[-1]
        options = [p for p in neighbors(here, rows, cols) if p not in seen]
        if not options:
            stack.pop()
            continue
        dest = rng.choice(options)
        connect(maze, here, dest)
        seen.add(dest)
        stack.append(dest)
    return maze


def solve(maze, here, goal, seen):
    if here in seen:
        return []
    seen.add(here)
    if here == goal:
        return [here]
    for other in sorted(maze[here]):
        tail = solve(maze, other, goal, seen)
        if tail:
            return [here] + tail
    return []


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


def draw_route(canvas, path):
    for a, b in zip(path, path[1:]):
        x1, y1 = 40 * a[1] + 20, 40 * a[0] + 20
        x2, y2 = 40 * b[1] + 20, 40 * b[0] + 20
        canvas.create_line(x1, y1, x2, y2, fill="#ffc35b", width=4)


def launch(tk, seed):
    root, canvas = make_window(tk)
    maze = carve(6, 8, seed)
    path = solve(maze, (0, 0), (5, 7), set())
    draw_walls(canvas, maze)
    draw_route(canvas, path)
    root.mainloop()


if __name__ == "__main__":
    import tkinter as tk
    import sys
    launch(tk, int(sys.argv[1]) if len(sys.argv) > 1 else 7)
```

## Restored

The map from the radio seed matches the survey plot. The crew follows the amber line through the ice and reaches daylight.
