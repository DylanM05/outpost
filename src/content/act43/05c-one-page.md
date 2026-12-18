---
id: press-one-page
kind: code
language: python
title: Print one finished chapter
system: Binding table
symbol: equipment
scene: tests
skills: python-publish, python-markdown
---

## Briefing

The librarian wants a proof copy of the wind chapter. Build it with the existing typesetter and the supplied edition template.

## Objective

Complete `publish_one(source, template)`. Read the UTF-8 Markdown at source. Use `page_parts` for the title and HTML, `apply_template` for the page frame and `output_path` for its destination. Create missing directories. Write the result as UTF-8, replacing any old file at the destination. The supplied call prints the wind chapter to disk. Leave the inputs intact and print nothing to the terminal.

## Concept

The reader, renderer and writer have different responsibilities. The source and destination are Path objects. The template is already a string. Use the template once and write the resulting string verbatim. Opening a file for writing replaces its contents, which keeps a second build from appending a duplicate page.

## Setup

```text
python-cli
```

## Hints

1. Start at the publish_one function near the bottom of the file.
2. Use both values returned by page_parts.

## Starter: guided

```diff
-    out.write_text(apply_template(template, title, body), encoding="utf-8")
+    # Does this chapter have its own shelf title?
+    out.write_text(apply_template(template, "Untitled", body), encoding="utf-8")
```

## Starter: standard

```python
from pathlib import Path
import shutil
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


def apply_template(template, title, body):
    values = {"{{title}}": escape(title, quote=False), "{{body}}": body}
    return re.sub(r"\{\{(?:title|body)\}\}", lambda m: values[m.group()], template)


def output_path(source):
    relative = source.relative_to("notes")
    return Path("site") / relative.with_suffix(".html")

def publish_one(source, template):
    pass

publish_one(Path("notes/storms/wind.md"), Path("template.html").read_text(encoding="utf-8"))
```

## Starter: challenge

```python
from pathlib import Path
import shutil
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


def apply_template(template, title, body):
    values = {"{{title}}": escape(title, quote=False), "{{body}}": body}
    return re.sub(r"\{\{(?:title|body)\}\}", lambda m: values[m.group()], template)


def output_path(source):
    relative = source.relative_to("notes")
    return Path("site") / relative.with_suffix(".html")

# Define publish_one above the supplied call.

publish_one(Path("notes/storms/wind.md"), Path("template.html").read_text(encoding="utf-8"))
```

## Checks

```python
def proof(text, frame):
    path = "site/storms/wind.html"
    files = {"template.html": frame, "notes/storms/wind.md": text}
    status, out, err, saved = run_cli([], files, [path])
    return saved.get(path, b"").decode()
expect("Body text", lambda: proof("Ice", "<main>{{body}}</main>"), "<main><p>Ice</p></main>")
expect("Wind title", lambda: proof("# Wind & Ice", "<title>{{title}}</title>"), "<title>Wind &amp; Ice</title>")
```

## Hidden checks

```python
source = "notes/storms/wind.md"
dest = "site/storms/wind.html"
files = {source: "Water **rises**", "template.html": "{{title}} {{body}}", dest: "stale"}
status, out, err, saved = run_cli([], files, [source, dest])
check("Clean rebuild", lambda: (status, out, err) == (0, "", "") and saved.get(source) == files[source].encode() and saved.get(dest) == b"Untitled <p>Water <strong>rises</strong></p>")
```

## Solution

```python
from pathlib import Path
import shutil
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


def apply_template(template, title, body):
    values = {"{{title}}": escape(title, quote=False), "{{body}}": body}
    return re.sub(r"\{\{(?:title|body)\}\}", lambda m: values[m.group()], template)


def output_path(source):
    relative = source.relative_to("notes")
    return Path("site") / relative.with_suffix(".html")


def publish_one(source, template):
    markdown = source.read_text(encoding="utf-8")
    title, body = page_parts(markdown)
    out = output_path(source)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(apply_template(template, title, body), encoding="utf-8")

publish_one(Path("notes/storms/wind.md"), Path("template.html").read_text(encoding="utf-8"))
```

## Restored

The wind chapter is ready for the librarian’s proofread.
