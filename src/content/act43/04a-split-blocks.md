---
id: press-split-blocks
kind: code
language: python
title: Separate the manuscript into blocks
system: Page layout
symbol: controller
scene: tests
skills: python-markdown
---

## Briefing

The scanner leaves different amounts of whitespace between paragraphs. A line with only spaces still marks a break.

## Objective

Write `split_blocks(text)`. Return a list of blocks, each a list of its nonblank lines without line endings. Treat any run of blank or whitespace-only lines as a separator. Keep spaces inside nonblank lines unchanged. Accept Unix and Windows line endings.

## Concept

The current list is the paragraph under construction. When a blank line appears, save a nonempty list and start a new one. The last paragraph may end at the end of the document without a separator. Use `splitlines()` to handle both common kinds of line ending.

## Hints

1. Use strip only for the blank-line decision.
2. After the loop, check for a final unsaved paragraph.

## Starter: guided

```diff
-    if current:
+    # Which final block is waiting to be saved?
+    if current and len(current) > 1:
```

## Starter: standard

```python
def split_blocks(text):
    blocks = []
    current = []
    return blocks
```

## Starter: challenge

```python

```

## Checks

```python
expect("Two paragraphs", lambda: get("split_blocks")("first\nsecond\n\nlast"), [['first', 'second'], ['last']])
expect("Only whitespace", lambda: get("split_blocks")(" \n\t"), [])
```

## Hidden checks

```python
expect("Windows", lambda: get("split_blocks")("\r\n# A\r\n \r\n  keep me  \r\n"), [['# A'], ['  keep me  ']])
expect("Several breaks", lambda: get("split_blocks")("a\n\n\nb"), [['a'], ['b']])
```

## Solution

```python
def split_blocks(text):
    blocks = []
    current = []
    for line in text.splitlines():
        if line.strip():
            current.append(line)
        elif current:
            blocks.append(current)
            current = []
    if current:
        blocks.append(current)
    return blocks
```

## Restored

The compositors receive one intact stack per paragraph.
