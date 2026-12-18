---
id: press-block-node
kind: code
language: python
title: Choose a block layout
system: Page layout
symbol: controller
scene: tests
skills: python-markdown, python-html
---

## Briefing

A page contains a route heading, a packing list and a quotation from the survey chief. Give each a different structure.

## Objective

Write `block_node(lines)` for a nonempty list of nonblank lines. A lone valid heading becomes h1, h2 or h3. A block entirely prefixed with `- ` becomes a ul of li elements. A block entirely prefixed with `> ` becomes a blockquote. Remove those prefixes. Everything else becomes a paragraph. Join wrapped paragraph and quotation lines with one space. Use inline_nodes for each text portion and return an Element.

## Concept

Classification is a decision about the whole block. Testing only its first line can turn a paragraph into a list. Lists need one group of children per item. A quote or paragraph has one inline stream that can span multiple source lines.

## Hints

1. Use all to inspect every candidate item.
2. A list and a quote both use a two-character prefix.

## Starter: guided

```diff
-    if all(line.startswith("- ") for line in lines):
+    # Does one dash make the whole block a list?
+    if any(line.startswith("- ") for line in lines):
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


def heading(line):
    marker, space, text = line.partition(" ")
    if space and marker in ("#", "##", "###") and text.strip():
        return len(marker), text.strip()
    return None


def block_node(lines):
    return Element("p", inline_nodes(" ".join(lines)))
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


def heading(line):
    marker, space, text = line.partition(" ")
    if space and marker in ("#", "##", "###") and text.strip():
        return len(marker), text.strip()
    return None
```

## Checks

```python
def render(lines):
    return get("block_node")(lines).render()
expect("Marked items", lambda: render(["- **rope**", "- axe"]), "<ul><li><strong>rope</strong></li><li>axe</li></ul>")
expect("Mixed paragraph", lambda: render(["- north", "then east"]), "<p>- north then east</p>")
expect("Section", lambda: render(["### C & D"]), "<h3>C &amp; D</h3>")
```

## Hidden checks

```python
expect("Quoted instructions", lambda: render(["> Read `x`", "> now"]), "<blockquote>Read <code>x</code> now</blockquote>")
expect("Wrapped title", lambda: render(["# Sky", "report"]), "<p># Sky report</p>")
expect("Image", lambda: render(["![Ice](ice.png)"]), '<p><img alt="Ice" src="ice.png"></p>')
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


def heading(line):
    marker, space, text = line.partition(" ")
    if space and marker in ("#", "##", "###") and text.strip():
        return len(marker), text.strip()
    return None


def block_node(lines):
    title = heading(lines[0])
    if len(lines) == 1 and title:
        level, text = title
        return Element(f"h{level}", inline_nodes(text))
    if all(line.startswith("- ") for line in lines):
        items = [Element("li", inline_nodes(line[2:])) for line in lines]
        return Element("ul", items)
    if all(line.startswith("> ") for line in lines):
        quote = " ".join(line[2:] for line in lines)
        return Element("blockquote", inline_nodes(quote))
    return Element("p", inline_nodes(" ".join(lines)))
```

## Restored

The packing list and the survey chief’s words have their own places on the page.
