---
id: press-static-assets
kind: code
language: python
title: Carry the illustrations
system: Print run
symbol: instrument
scene: tests
skills: python-publish
---

## Briefing

Two chapters use illustrations with the same file name. Flattening the asset directory would overwrite one of them.

## Objective

Write a script to copy every file under `assets` to the same relative location under `site/assets`. Include nested folders and binary files, create needed parent directories, and leave the originals untouched. Produce no output. Work with ordinary directories and files only. The destination starts empty.

## Concept

Use `Path.rglob("*")` to visit descendants and `is_file()` to skip directories. The path relative to the source folder identifies each asset uniquely. `shutil.copyfile` preserves file bytes without trying to decode an image as text. Empty folders do not need to be recreated.

## Setup

```text
python-cli
```

## Hints

1. A bare file name loses the chapter folder.
2. Build the parent folder before copying each file.

## Starter: guided

```diff
-        target = Path("site/assets") / item.relative_to(source)
+        # Which part distinguishes two files named map.bin?
+        target = Path("site/assets") / item.name
```

## Starter: standard

```python
from pathlib import Path
import shutil

source = Path("assets")
```

## Starter: challenge

```python

```

## Checks

```python
items = {"assets/base.css": "p{}", "assets/east/map.bin": b"\xff\x00", "assets/west/map.bin": b"\x01"}
names = ["site/" + name for name in items]
status, out, err, saved = run_cli([], items, names)
check("Root stylesheet", lambda: status == 0 and saved.get(names[0]) == b"p{}")
check("Two different maps", lambda: saved.get(names[1]) == b"\xff\x00" and saved.get(names[2]) == b"\x01", "Keep the east and west folders.")
```

## Hidden checks

```python
name = "assets/a/b/c/chart"
status, out, err, saved = run_cli([], {name: b"\x00\x11"}, [name, "site/" + name])
check("Deep copy", lambda: status == 0 and not out and not err and saved == {name: b"\x00\x11", "site/" + name: b"\x00\x11"})
```

## Solution

```python
from pathlib import Path
import shutil

source = Path("assets")
for item in source.rglob("*"):
    if item.is_file():
        target = Path("site/assets") / item.relative_to(source)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(item, target)
```

## Restored

The east and west illustrations reach their own chapters intact.
