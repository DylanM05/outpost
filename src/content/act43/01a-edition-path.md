---
id: press-edition-path
kind: predict
language: python
title: Plan a static edition
system: Print run
symbol: instrument
scene: console
skills: python-publish, reading-code
---

## Briefing

The field crews have unreliable connections at the ridge. They need a manual that opens from a folder without a running application server.

## Objective

Follow each page from its source folder to its new path. Watch the two dots in the weather filename. Type each line exactly as it prints.

## Concept

A static site generator does its work before readers visit. It reads notes and templates, then writes ready-to-open HTML files. Keep the directories inside the source tree when choosing output paths. Two files named index can then live in different chapters.

The `pathlib` operation `relative_to` removes a known leading path. `with_suffix` changes just the final extension. The `/` operator joins paths. This example uses POSIX paths so the printed separators are predictable.

## Hints

1. Remove the leading notes directory.
2. Only the final extension changes.

## Program

```python
from pathlib import PurePosixPath

book = PurePosixPath("notes")
for page in [book / "index.md", book / "weather" / "wind.v2.md"]:
    name = page.relative_to(book).with_suffix(".html")
    print(PurePosixPath("site") / name)
```

## Output

```text
site/index.html
site/weather/wind.v2.html
```

## Restored

The table of contents keeps each chapter under its own path.
