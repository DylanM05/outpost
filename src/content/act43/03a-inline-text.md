---
id: press-inline-text
kind: code
language: python
title: Render inline emphasis
system: Inline compositor
symbol: instrument
scene: tests
skills: python-markdown, python-html
---

## Briefing

Writers mark key words in bold. They also quote commands that contain literal pairs of stars.

## Objective

Write `inline_html(text)`. Escape ampersands and angle brackets as text. Render a nonempty backtick span as `<code>…</code>` and a nonempty pair of double-asterisk marks as `<strong>…</strong>`. Keep marks inside code literal. Leave unmatched delimiters alone. The input has no other nesting.

## Concept

A **regular expression** is a pattern that describes text. These pieces are enough here:

- `[^_]+` matches one or more characters that are not an underscore.
- Parentheses capture the part you want to keep.
- `*` has a special meaning, so write `\*` for a real star.
- `A|B` matches either pattern.

Together, `r"_([^_]+)_"` finds text between two underscores and captures the words inside. The `r` keeps Python from changing the backslashes.

`re.sub(pattern, replacement, text)` replaces every match. Python’s `re.sub` also accepts a function that receives each match, and `match.groups()` returns its captures in order. A pattern with two alternatives separated by `|` can recognize a complete code span or a complete bold span. The capture for the unused alternative is `None`. Matching both forms in one pass keeps later replacements from changing the content inside code. Escape the text before generating any tags.

## Hints

1. Use one capture for each kind of span.
2. A pair of double stars asks for strong emphasis.

## Starter: guided

```diff
-        return f"<strong>{bold}</strong>"
+        # Do commands and emphasis use the same tag?
+        return f"<code>{bold}</code>"
```

## Starter: standard

```python
from html import escape
import re


def inline_html(text):
    return escape(text, quote=False)
```

## Starter: challenge

```python
from html import escape
import re
```

## Checks

```python
expect("Code and bold", lambda: get("inline_html")("Read `x < 3` and **go**"), 'Read <code>x &lt; 3</code> and <strong>go</strong>')
expect("Plain text", lambda: get("inline_html")("A & B"), 'A &amp; B')
```

## Hidden checks

```python
expect("Literal stars", lambda: get("inline_html")("`**pow**` **now**"), '<code>**pow**</code> <strong>now</strong>')
expect("Incomplete", lambda: get("inline_html")("**open"), '**open')
expect("Quotes", lambda: get("inline_html")('Say "go"'), 'Say "go"')
```

## Solution

```python
from html import escape
import re


def inline_html(text):
    def render(match):
        code, bold = match.groups()
        if code is not None:
            return f"<code>{code}</code>"
        return f"<strong>{bold}</strong>"

    return re.sub(r"`([^`]+)`|\*\*([^*]+)\*\*", render, escape(text, quote=False))
```

## Restored

The printed commands now retain their literal stars.
