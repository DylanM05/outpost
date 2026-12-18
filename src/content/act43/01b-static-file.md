---
id: press-static-file
kind: code
language: python
title: Print the first static page
system: Print run
symbol: instrument
scene: tests
skills: python-publish, python-cli
---

## Briefing

Before building a full compiler, run a single page through the press. It must be readable as a file after the program exits.

## Objective

Write a Python script that reads `notes/index.txt` as UTF-8. Create the missing `site` folder and write `site/index.html` as UTF-8 containing exactly `<p>TEXT</p>` with the original text inside. The fixture contains plain text without HTML special characters. Preserve whitespace. Exit normally without printing. Outpost supplies a fresh folder on each check.

## Concept

A command can create an artifact without printing it. The `Path` methods `read_text` and `write_text` open, process and close files. Call `mkdir(parents=True, exist_ok=True)` on the destination’s parent before writing. Keeping source and output in separate folders lets you regenerate an edition without editing the notes.

## Setup

```text
python-cli
```

## Hints

1. Import Path from pathlib.
2. Read the text verbatim, including any spaces at the edges.

## Starter: guided

```diff
-out.write_text(f"<p>{text}</p>", encoding="utf-8")
+# Should the press discard any of the original spacing?
+out.write_text(f"<p>{text.strip()}</p>", encoding="utf-8")
```

## Starter: standard

```python
from pathlib import Path

out = Path("site/index.html")
```

## Starter: challenge

```python

```

## Checks

```python
def page(text):
    status, out, err, files = run_cli([], {"notes/index.txt": text}, ["site/index.html"])
    return status, out, err, files.get("site/index.html", b"").decode()
expect("First edition", lambda: page("Ridge"), (0, "", "", "<p>Ridge</p>"))
expect("Keep whitespace", lambda: page("  A "), (0, "", "", "<p>  A </p>"))
```

## Hidden checks

```python
expect("UTF-8", lambda: page("Café\n雪"), (0, "", "", "<p>Café\n雪</p>"))
expect("Blank page", lambda: page(""), (0, "", "", "<p></p>"))
```

## Solution

```python
from pathlib import Path

text = Path("notes/index.txt").read_text(encoding="utf-8")
out = Path("site/index.html")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(f"<p>{text}</p>", encoding="utf-8")
```

## Restored

The crew opens its first HTML page straight from disk.
