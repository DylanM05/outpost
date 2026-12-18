---
id: press-elements
kind: code
language: python
title: Render nested elements
system: Type blocks
symbol: equipment
scene: tests
skills: python-html, recursion
---

## Briefing

The manual has captions with emphasized words and images without closing tags. Build a renderer that handles either shape.

## Objective

Complete `Element(tag, children, attrs=None)`. Snapshot the supplied children and optional attributes. Render an opening tag with `attributes`, each child’s rendered HTML in order, then a closing tag. An `img` has only its opening tag. Children are Text or Element objects. The press supplies trusted tag and attribute names.

## Concept

Each child exposes the same `render()` operation. A leaf escapes its own text. A parent asks each child for HTML and joins those strings without escaping them again. This is recursive rendering because an Element can contain another Element. A void element such as an image ends after the opening tag.

## Hints

1. Call the child method, keeping the result in the original order.
2. The closing tag must match the opening name.

## Starter: guided

```diff
-        return opening + body + f"</{self.tag}>"
+        # Can every element use the same closing tag?
+        return opening + body + "</div>"
```

## Starter: standard

```python
from html import escape


class Text:
    def __init__(self, value):
        self.value = value

    def render(self):
        return escape(self.value, quote=False)


def attributes(values):
    return "".join(f' {key}="{escape(value, quote=True)}"' for key, value in sorted(values.items()))


class Element:
    def __init__(self, tag, children, attrs=None):
        self.tag = tag
        self.children = list(children)
        self.attrs = dict(attrs or {})

    def render(self):
        return ""
```

## Starter: challenge

```python
from html import escape


class Text:
    def __init__(self, value):
        self.value = value

    def render(self):
        return escape(self.value, quote=False)


def attributes(values):
    return "".join(f' {key}="{escape(value, quote=True)}"' for key, value in sorted(values.items()))
```

## Checks

```python
T, E = get("Text"), get("Element")
expect("Image", lambda: E("img", [], {"alt": "A&B"}).render(), '<img alt="A&amp;B">')
expect("Nested note", lambda: E("p", [T("Keep "), E("strong", [T("A<B")])]).render(), "<p>Keep <strong>A&lt;B</strong></p>")
```

## Hidden checks

```python
kids, options = [T("A"), T(" B")], {"title": "x"}
node = E("span", kids, options)
kids.clear()
options.clear()
expect("Snapshot", lambda: node.render(), '<span title="x">A B</span>')
expect("Empty section", lambda: E("section", []).render(), "<section></section>")
```

## Solution

```python
from html import escape


class Text:
    def __init__(self, value):
        self.value = value

    def render(self):
        return escape(self.value, quote=False)


def attributes(values):
    return "".join(f' {key}="{escape(value, quote=True)}"' for key, value in sorted(values.items()))


class Element:
    def __init__(self, tag, children, attrs=None):
        self.tag = tag
        self.children = list(children)
        self.attrs = dict(attrs or {})

    def render(self):
        opening = f"<{self.tag}{attributes(self.attrs)}>"
        if self.tag == "img":
            return opening
        body = "".join(child.render() for child in self.children)
        return opening + body + f"</{self.tag}>"
```

## Restored

The renderer handles a whole page tree with one call.
