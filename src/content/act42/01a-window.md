---
id: tunnel-window
kind: code
language: python
title: Open the survey window
system: Plotter calibration
symbol: instrument
scene: tests
skills: python-canvas
---

## Briefing

The mountain rescue crew needs a desktop map that works away from the network. Start with an empty drawing surface.

## Objective

Write `make_window(tk)` using the supplied toolkit. Create a `tk.Tk()` window, title it `Ice tunnels` and create a `tk.Canvas` attached to that window with width 320, height 240 and `bg="#162d32"`. Call its `pack()` method and return `(root, canvas)`. Keep the desktop entry code below the function.

Outpost tests the setup with a recording toolkit. To see the actual window locally, run `python3 -m tkinter` to confirm Tk is available, then save your code as `main.py` and run `python3 main.py`. Close the test window to return to the shell.

## Concept

Tkinter is Python’s interface to Tk. A root window owns the widgets inside it. A canvas is a widget that draws lines and shapes. Create it with `tk.Canvas(root, width=100, height=80, bg="#162d32")`. A geometry manager such as `pack` puts the widget in the window. The event loop `root.mainloop()` keeps processing actions until the window closes. Start it only when running the script directly so tests can import the functions.

## Setup

```text
python-canvas
```

## Hints

1. Create the root before its child canvas.
2. The landscape display is wider than it is tall.

## Starter: guided

```diff
-    canvas = tk.Canvas(root, width=320, height=240, bg="#162d32")
+    # How tall is the plotting area?
+    canvas = tk.Canvas(root, width=320, height=320, bg="#162d32")
```

## Starter: standard

```python
def make_window(tk):
    root = tk.Tk()
    canvas = tk.Canvas(root)
    return root, canvas


if __name__ == "__main__":
    import tkinter as tk
    root, canvas = make_window(tk)
    root.mainloop()
```

## Starter: challenge

```python
if __name__ == "__main__":
    import tkinter as tk
    root, canvas = make_window(tk)
    root.mainloop()
```

## Checks

```python
class Window:
    def title(self, text):
        self.caption = text

class Screen:
    def __init__(self, parent, **options):
        self.parent = parent
        self.options = options
        self.packed = False

    def pack(self):
        self.packed = True

class Toolkit:
    Tk = Window
    Canvas = Screen

root, canvas = get("make_window")(Toolkit)
check("Window title", lambda: root.caption == "Ice tunnels", "Call title on the root window.")
check("Attach the canvas", lambda: canvas.parent is root and canvas.packed, "Pack the child of the root.")
check("Plot dimensions", lambda: canvas.options.get("width") == 320 and canvas.options.get("height") == 240, "Use 320 by 240 pixels.")
```

## Hidden checks

```python
check("Dark background", lambda: canvas.options.get("bg") == "#162d32", "Use the requested canvas background.")
other, second = get("make_window")(Toolkit)
check("Independent window", lambda: other is not root and second.parent is other)
```

## Solution

```python
def make_window(tk):
    root = tk.Tk()
    root.title("Ice tunnels")
    canvas = tk.Canvas(root, width=320, height=240, bg="#162d32")
    canvas.pack()
    return root, canvas


if __name__ == "__main__":
    import tkinter as tk
    root, canvas = make_window(tk)
    root.mainloop()
```

## Restored

The operator has a portable 320 by 240 plotting surface.
