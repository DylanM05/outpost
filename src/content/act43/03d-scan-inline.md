---
id: press-scan-inline
kind: code
language: python
title: Keep the words between spans
system: Inline compositor
symbol: instrument
scene: tests
skills: python-markdown, python-html
---

## Briefing

The first draft kept every link but lost the instructions between them. Combine all four kinds of inline markup in a single scan.

## Objective

Write `inline_nodes(text)`. Return a list of nodes in reading order. Recognize nonempty backtick spans, double-star emphasis, `[label](path)` and `![label](path)`. Use the supplied reference helper for links and images. Keep unmatched text, including gaps and the ending, as Text. Input forms do not nest except for literal symbols in code. An empty string returns an empty list.

## Concept

Each match from `re.finditer` has start and end offsets. Store the end of the previous match in a cursor. The substring between the cursor and the next start is ordinary text. Emit that before the new node. After the loop, check for leftover text even if there were no matches.

## Hints

1. Use the provided pattern to get code, emphasis, an optional bang, a label and a target.
2. After the final match, the cursor may still be short of the end.

## Starter: guided

```diff
-    if cursor < len(text):
+    # When is there still a suffix to emit?
+    if cursor > len(text):
```

## Starter: standard

```python
import re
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


def local_target(target):
    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("/")


def reference(label, target, image):
    if not local_target(target):
        return Text(label)
    if image:
        return Element("img", [], {"src": target, "alt": label})
    return Element("a", [Text(label)], {"href": target})


def inline_nodes(text):
    pattern = r"`([^`]+)`|\*\*([^*]+)\*\*|(!?)\[([^\]]*)\]\(([^)]+)\)"
    return []
```

## Starter: challenge

```python
import re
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


def local_target(target):
    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("/")


def reference(label, target, image):
    if not local_target(target):
        return Text(label)
    if image:
        return Element("img", [], {"src": target, "alt": label})
    return Element("a", [Text(label)], {"href": target})
```

## Checks

```python
def render(s):
    return "".join(node.render() for node in get("inline_nodes")(s))
expect("Adjacent forms", lambda: render("Use **rope**[map](ice.html)"), 'Use <strong>rope</strong><a href="ice.html">map</a>')
expect("Ending", lambda: render("`a < b` & more"), "<code>a &lt; b</code> &amp; more")
```

## Hidden checks

```python
expect("Literal markup", lambda: render("`**x**`"), "<code>**x**</code>")
expect("Image", lambda: render("![A&B](p.png)"), '<img alt="A&amp;B" src="p.png">')
expect("Bad path", lambda: render("[A](//abs) end"), "A end")
expect("Empty", lambda: get("inline_nodes")(""), [])
```

## Solution

```python
import re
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


def local_target(target):
    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("/")


def reference(label, target, image):
    if not local_target(target):
        return Text(label)
    if image:
        return Element("img", [], {"src": target, "alt": label})
    return Element("a", [Text(label)], {"href": target})


def inline_nodes(text):
    pattern = r"`([^`]+)`|\*\*([^*]+)\*\*|(!?)\[([^\]]*)\]\(([^)]+)\)"
    nodes = []
    cursor = 0
    for token in re.finditer(pattern, text):
        if token.start() > cursor:
            nodes.append(Text(text[cursor:token.start()]))
        code, bold, bang, label, target = token.groups()
        if code is not None:
            nodes.append(Element("code", [Text(code)]))
        elif bold is not None:
            nodes.append(Element("strong", [Text(bold)]))
        else:
            nodes.append(reference(label, target, bool(bang)))
        cursor = token.end()
    if cursor < len(text):
        nodes.append(Text(text[cursor:]))
    return nodes
```

## Restored

The complete sentence survives the inline scan.
