---
id: press-output-path
kind: code
language: python
title: Route chapters to their folders
system: Binding table
symbol: equipment
scene: tests
skills: python-publish
---

## Briefing

The east and west teams each wrote a page called index.md. The press must keep both editions in the output tree.

## Objective

Write `output_path(source)`. The input is a pathlib Path under `notes` ending in `.md`. Return a Path under `site` with the same relative folders and the final extension replaced by `.html`. Keep earlier periods in file names. Do not write files yet.

## Concept

Directory layout is part of the published site because a relative link starts from the page’s own folder. The method `relative_to("notes")` preserves all names below the source root. The `with_suffix` method replaces only the last extension.

## Hints

1. Start with the portion below notes.
2. Do you want the name alone or the complete relative path?

## Starter: guided

```diff
-    return Path("site") / relative.with_suffix(".html")
+    # Which part of the path keeps chapters separate?
+    return Path("site") / relative.with_suffix(".html").name
```

## Starter: standard

```python
from pathlib import Path


def output_path(source):
    return Path("site") / source.name
```

## Starter: challenge

```python
from pathlib import Path
```

## Checks

```python
from pathlib import Path
expect("Root chapter", lambda: get("output_path")(Path("notes/index.md")), Path("site/index.html"))
expect("Nested chapter", lambda: get("output_path")(Path("notes/east/index.md")), Path("site/east/index.html"))
```

## Hidden checks

```python
expect("Dotted file", lambda: get("output_path")(Path("notes/ch.1/sub/a.b.md")), Path("site/ch.1/sub/a.b.html"))
```

## Solution

```python
from pathlib import Path


def output_path(source):
    relative = source.relative_to("notes")
    return Path("site") / relative.with_suffix(".html")
```

## Restored

The index pages now have different addresses.
