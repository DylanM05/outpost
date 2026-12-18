---
id: press-page-parts
kind: code
language: python
title: Set the title and body
system: Page layout
symbol: controller
scene: tests
skills: python-markdown, python-publish
---

## Briefing

The digital shelf takes its label from a page’s first main heading. The heading also needs to stay visible in the chapter.

## Objective

Write `page_parts(markdown)`. Return a tuple containing the first standalone level-one heading’s unescaped text and the rendered page body. Use `Untitled` when no such heading exists. Main headings use plain text. Render every block in order with the provided helpers, including headings. Separate HTML blocks with one newline and add no final newline.

## Concept

A page has two consumers. The template wants the original title so it can escape it once. The article needs the HTML produced by each block. Build both from one list of blocks. Stop searching for the title when you find a single-line level-one heading, then render the entire list.

## Hints

1. Keep a default title for articles without a main heading.
2. Only the first qualifying heading sets the title.

## Starter: guided

```diff
-            break
+            # Should a later main heading replace the first?
+            continue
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


def page_parts(markdown):
    blocks = split_blocks(markdown)
    return "Untitled", ""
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

## Checks

```python
expect("Two headings", lambda: get("page_parts")("# First\n\n# Second"), ('First', '<h1>First</h1>\n<h1>Second</h1>'))
expect("Secondary only", lambda: get("page_parts")("## East\n\nSnow"), ('Untitled', '<h2>East</h2>\n<p>Snow</p>'))
```

## Hidden checks

```python
expect("Empty", lambda: get("page_parts")(""), ('Untitled', ''))
expect("Raw title", lambda: get("page_parts")("Intro\n\n# A & B\n\n- x\n- y"), ('A & B', '<p>Intro</p>\n<h1>A &amp; B</h1>\n<ul><li>x</li><li>y</li></ul>'))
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


def page_parts(markdown):
    blocks = split_blocks(markdown)
    title = "Untitled"
    for lines in blocks:
        info = heading(lines[0])
        if len(lines) == 1 and info and info[0] == 1:
            title = info[1]
            break
    body = "\n".join(block_node(lines).render() for lines in blocks)
    return title, body
```

## Restored

The shelf label and the chapter title agree.
