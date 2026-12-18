---
id: press-heading
kind: code
language: python
title: Read a heading marker
system: Page layout
symbol: controller
scene: tests
skills: python-markdown
---

## Briefing

The press mistakes room numbers such as #12 for section headings. Check the marker and the space that follows it.

## Objective

Write `heading(line)`. Only one, two or three leading number signs followed by a space and nonblank text make a heading. Return a tuple of its level and the remaining text trimmed at both ends. Otherwise return None. A leading space before the marker is significant.

## Concept

A call to `partition(" ")` returns the part before the first space, the separator itself and the remainder. If there is no separator, the last two strings are empty. Match the entire first part against the permitted markers. Counting every number sign in the line would include ones in the title itself.

## Hints

1. Check the marker before counting it.
2. The rest of the title may contain a room number.

## Starter: guided

```diff
-        return len(marker), text.strip()
+        # Do number signs in the title set its level?
+        return line.count("#"), text.strip()
```

## Starter: standard

```python
def heading(line):
    marker, space, text = line.partition(" ")
    return None
```

## Starter: challenge

```python

```

## Checks

```python
expect("Section", lambda: get("heading")("## Cables"), (2, 'Cables'))
expect("Room number", lambda: get("heading")("# Room #12"), (1, 'Room #12'))
expect("Missing space", lambda: get("heading")("###Cold"), None)
```

## Hidden checks

```python
expect("Extra spacing", lambda: get("heading")("###   Third  "), (3, 'Third'))
expect("Empty title", lambda: get("heading")("##   "), None)
expect("Unsupported depth", lambda: get("heading")("#### Four"), None)
expect("Indented", lambda: get("heading")(" # One"), None)
```

## Solution

```python
def heading(line):
    marker, space, text = line.partition(" ")
    if space and marker in ("#", "##", "###") and text.strip():
        return len(marker), text.strip()
    return None
```

## Restored

The typesetter gives section numbers and room numbers separate jobs.
