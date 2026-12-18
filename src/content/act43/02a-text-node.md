---
id: press-text-node
kind: code
language: python
title: Print literal text safely
system: Type blocks
symbol: equipment
scene: tests
skills: python-html
---

## Briefing

The weather notes contain comparisons like 3 < 5. The browser must display the symbols as written.

## Objective

Implement `Text(value)` with a `render()` method. Return the original string with `&`, `<` and `>` escaped as HTML text. Keep quotes and apostrophes intact. Repeated calls must return the same result.

## Concept

A text node holds literal content. HTML reserves angle brackets for tags and ampersands for entities. Escape the content when rendering, leaving the original value available for the next render. Python’s `html.escape` handles the replacements in a safe order. Its `quote=False` mode suits text between tags.

## Hints

1. Keep the original string on self.
2. Return the escaped string without assigning it back.

## Starter: guided

```diff
-        return escape(self.value, quote=False)
+        # Which characters need escaping between tags?
+        return escape(self.value)
```

## Starter: standard

```python
from html import escape


class Text:
    def __init__(self, value):
        self.value = value

    def render(self):
        return self.value
```

## Starter: challenge

```python
from html import escape
```

## Checks

```python
expect("Comparison", lambda: get("Text")("A < B & C").render(), 'A &lt; B &amp; C')
expect("Spoken words", lambda: get("Text")('Say "ice"').render(), 'Say "ice"')
```

## Hidden checks

```python
node = get("Text")("<b> &amp;")
expect("Repeated render", lambda: [node.render(), node.render()], ["&lt;b&gt; &amp;amp;"] * 2)
expect("Empty text", lambda: get("Text")("").render(), "")
```

## Solution

```python
from html import escape


class Text:
    def __init__(self, value):
        self.value = value

    def render(self):
        return escape(self.value, quote=False)
```

## Restored

The printed temperature comparisons match the notebook.
