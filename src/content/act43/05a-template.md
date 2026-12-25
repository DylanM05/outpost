---
id: press-template
kind: code
language: python
title: Bind the page to a template
system: Binding table
symbol: equipment
scene: tests
skills: python-publish, python-html
---

## Briefing

The press prints the same page frame for every chapter. One note explains how to write a template, so its own placeholder examples must survive unchanged.

## Objective

Write `apply_template(template, title, body)`. Replace every original `{{title}}` with the title escaped as HTML text, and every original `{{body}}` with already-rendered HTML. Replace only markers in the original template. Leave unknown markers and all whitespace alone. Both markers appear in text positions.

## Concept

A pair of successive replace calls can accidentally interpret a marker inserted by the first call. One `re.sub` pass over the original template avoids that. Braces have a special meaning in a pattern, so write `\{` and `\}` for real ones. A callback returns the replacement for each original match, and `match.group()` is the whole matched text. Returning body HTML unchanged preserves real tags.

## Hints

1. Create a mapping for the two known markers.
2. The title has not yet been escaped. The body has.

## Starter: guided

```diff
-    values = {"{{title}}": escape(title, quote=False), "{{body}}": body}
+    # Which input still contains unescaped text?
+    values = {"{{title}}": title, "{{body}}": body}
```

## Starter: standard

```python
from html import escape
import re


def apply_template(template, title, body):
    return template
```

## Starter: challenge

```python
from html import escape
import re
```

## Checks

```python
expect("Markup retained", lambda: get("apply_template")("<main>{{body}}</main>", "A", "<p>Ice</p>"), '<main><p>Ice</p></main>')
expect("Title once", lambda: get("apply_template")("{{title}} / {{title}}", "A&B", ""), 'A&amp;B / A&amp;B')
```

## Hidden checks

```python
expect("Literal placeholders", lambda: get("apply_template")("{{title}} {{body}} {{other}}", "{{body}}", "<b>{{title}}</b>"), '{{body}} <b>{{title}}</b> {{other}}')
expect("Comparison", lambda: get("apply_template")("{{title}}", "1 < 2", ""), '1 &lt; 2')
```

## Solution

```python
from html import escape
import re


def apply_template(template, title, body):
    values = {"{{title}}": escape(title, quote=False), "{{body}}": body}
    return re.sub(r"\{\{(?:title|body)\}\}", lambda m: values[m.group()], template)
```

## Restored

The field manual can explain its own template without losing the examples.
