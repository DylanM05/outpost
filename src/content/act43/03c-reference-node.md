---
id: press-reference-node
kind: code
language: python
title: Typeset links and images
system: Inline compositor
symbol: instrument
scene: tests
skills: python-markdown, python-html
---

## Briefing

A picture needs an alternative label. A cross-reference needs visible link text. Both arrive as a label and a path.

## Objective

Use the supplied classes and `local_target`. Write `reference(label, target, image)` returning a renderable node. A rejected target produces plain Text containing just the label. For a valid image return an img with alt and src. Otherwise return an anchor with href and a Text child. Supply the original unescaped label to the node.

## Concept

A node separates the choice of tag from how it is printed. In an image, the caption belongs to the quoted alt attribute. In an anchor, the same caption becomes visible text between tags. The renderer handles escaping in the correct context.

## Hints

1. Reject an unsuitable target before choosing a tag.
2. The image description is the label, not the path.

## Starter: guided

```diff
-        return Element("img", [], {"src": target, "alt": label})
+        # What does a reader need if the image cannot load?
+        return Element("img", [], {"src": target, "alt": target})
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
    return Text(label)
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
```

## Checks

```python
def render(label, target, image=False):
    return get("reference")(label, target, image).render()
expect("Chapter link", lambda: render("Cold & wet", "snow.html"), '<a href="snow.html">Cold &amp; wet</a>')
expect("Image description", lambda: render('Map "A"', "map.png", True), '<img alt="Map &quot;A&quot;" src="map.png">')
```

## Hidden checks

```python
expect("Unsupported destination", lambda: render("A<B", "//remote/x", True), "A&lt;B")
expect("Fragment", lambda: render("Start", "#top"), '<a href="#top">Start</a>')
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
```

## Restored

The manual now includes both readable links and image descriptions.
