---
id: press-attributes
kind: code
language: python
title: Quote a tag’s attributes
system: Type blocks
symbol: equipment
scene: tests
skills: python-html
---

## Briefing

The librarian wants image descriptions that include quotation marks. One unescaped quote can end a description early.

## Objective

Write `attributes(values)`. Keys are trusted HTML attribute names and values are strings. Return the attributes in ascending key order, each starting with one space and written as `key="value"`. Escape values with `html.escape` including both kinds of quote. Empty input returns an empty string.

## Concept

Inside a double-quoted attribute a literal double quote could close the value. The default `escape` behavior also replaces apostrophes. Escape the value first, then wrap it in the markup you control. Sorting name and value pairs gives reproducible HTML for comparisons.

## Hints

1. Sort the dictionary items by name.
2. Use quote-aware escaping for every attribute value.

## Starter: guided

```diff
-    return "".join(f' {key}="{escape(value, quote=True)}"' for key, value in sorted(values.items()))
+    # Which character closes this attribute value?
+    return "".join(f' {key}="{escape(value, quote=False)}"' for key, value in sorted(values.items()))
```

## Starter: standard

```python
from html import escape


def attributes(values):
    return ""
```

## Starter: challenge

```python
from html import escape
```

## Checks

```python
expect("One value", lambda: get("attributes")({"id": "ridge"}), ' id="ridge"')
expect("Title with quotes", lambda: get("attributes")({"title": 'A "B"'}), ' title="A &quot;B&quot;"')
```

## Hidden checks

```python
expect("No attributes", lambda: get("attributes")({}), "")
expect("Order and symbols", lambda: get("attributes")({"z": "3 > 1", "a": "A&B"}), ' a="A&amp;B" z="3 &gt; 1"')
```

## Solution

```python
from html import escape


def attributes(values):
    return "".join(f' {key}="{escape(value, quote=True)}"' for key, value in sorted(values.items()))
```

## Restored

The description survives quotation marks and ampersands.
