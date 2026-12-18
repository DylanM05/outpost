---
id: press-manual
kind: code
language: python
title: Publish the field manual
system: Edition release
symbol: controller
scene: tests
skills: python-publish, python-markdown, python-html
assessment: true
---

## Briefing

The new field manual is due before the relief crew departs. A finished edition has several chapters and two sets of illustrations. Make one command build the entire folder.

## Objective

Complete the Python script. The supplied renderer supports headings, paragraphs, lists, quotes, inline code, emphasis, relative links and images. The checks run your program in a folder containing `template.html`, `notes` and optionally `assets`. All input files are ordinary files.

1. Read the UTF-8 template once. Recursively process every file ending in lowercase `.md` under notes. Ignore unrelated files.
2. Read each chapter as UTF-8. Use `page_parts` and `apply_template` to render the title and body. Preserve relative links as written. Write the exact result as UTF-8 to the path from `output_path`. Create missing directories. Replace outdated pages when rebuilding.
3. Copy every asset, including nested binary files, under `site/assets` with its relative path intact. Keep the original notes, template and assets unchanged. Preserve unrelated files already in site. Finish with status 0 and no console output.
4. Download your program from the Dossier after passing. In a fresh project folder create `notes/index.md` containing `# Ridge` and a `template.html` containing `<!doctype html><meta charset="utf-8"><title>{{title}}</title><main>{{body}}</main>`. Run `python3 press-manual.py` and open `site/index.html`. Add a second chapter and link to its generated HTML page from the index, then rebuild.

Put your implementation at the bottom of the provided file. Keep the entry point so the download runs directly.

## Concept

A static build maps source paths to destination paths. Markdown pages need interpretation. Assets need a byte-for-byte copy. Maintain the directory structure in both operations so existing relative references work on disk. Because the source folders and output folder are siblings, a rebuild cannot discover its own generated pages.

## Setup

```text
python-cli
```

## Hints

1. Use a recursive search rooted at notes for the chapters.
2. Call page_parts before filling the template. Create each destination parent before writing.
3. An asset’s relative path starts below assets. Preserve all of it under site/assets.

## Starter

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


def build():
    pass


if __name__ == "__main__":
    build()
```

## Checks

```python
frame = "<title>{{title}}</title><main>{{body}}</main>"
inputs = {
    "template.html": frame,
    "notes/index.md": "# Ridge & Ice\n\nRead [Wind](east/wind.html).",
    "notes/east/wind.md": "# Wind\n\n- **rope**\n- `axe`",
    "notes/west/wind.md": "![Sky](../assets/west/map.png)",
    "assets/east/map.png": b"\x89E\x00",
    "assets/west/map.png": b"\x89W\xff",
}
names = ["site/index.html", "site/east/wind.html", "site/west/wind.html", "site/assets/east/map.png", "site/assets/west/map.png"]
status, out, err, files = run_cli([], inputs, names)
expect("Silent build", lambda: (status, out, err), (0, "", ""))
expect("Linked index", lambda: files.get(names[0], b"").decode(), '<title>Ridge &amp; Ice</title><main><h1>Ridge &amp; Ice</h1>\n<p>Read <a href="east/wind.html">Wind</a>.</p></main>')
expect("East chapter", lambda: files.get(names[1], b"").decode(), "<title>Wind</title><main><h1>Wind</h1>\n<ul><li><strong>rope</strong></li><li><code>axe</code></li></ul></main>")
expect("West chapter", lambda: files.get(names[2], b"").decode(), '<title>Untitled</title><main><p><img alt="Sky" src="../assets/west/map.png"></p></main>')
check("Both illustrations", lambda: files.get(names[3]) == b"\x89E\x00" and files.get(names[4]) == b"\x89W\xff", "Keep both directories and all binary bytes.")
```

## Hidden checks

```python
source = "notes/weather/winter/雪.1.md"
dest = "site/weather/winter/雪.1.html"
extra = "site/local.txt"
docs = {source: "# Snow\n\n> C < D\n> café", "notes/ignore.txt": "skip", "template.html": "{{body}}", dest: "stale", extra: "keep"}
status, out, err, saved = run_cli([], docs, [source, dest, extra, "template.html", "site/ignore.html", "site/ignore.txt"])
check("No asset directory", lambda: (status, out, err) == (0, "", ""))
expect("Replace nested page", lambda: saved.get(dest, b"").decode(), "<h1>Snow</h1>\n<blockquote>C &lt; D café</blockquote>")
check("Keep other files", lambda: saved.get(source) == docs[source].encode() and saved.get(extra) == b"keep" and saved.get("template.html") == b"{{body}}")
check("Select Markdown only", lambda: "site/ignore.html" not in saved and "site/ignore.txt" not in saved)
original = ["assets/east/map.png", "assets/west/map.png", "notes/index.md"]
_, _, _, saved = run_cli([], inputs, original)
check("Sources survive", lambda: all(saved.get(k) == (inputs[k].encode() if isinstance(inputs[k], str) else inputs[k]) for k in original))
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


def build():
    template = Path("template.html").read_text(encoding="utf-8")
    for source in Path("notes").rglob("*.md"):
        if source.is_file():
            publish_one(source, template)
    source = Path("assets")
    for item in source.rglob("*"):
        if item.is_file():
            target = Path("site/assets") / item.relative_to(source)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(item, target)


if __name__ == "__main__":
    build()
```

## Restored

Both illustration sets and the nested chapters travel with the new edition. The relief crew opens the field manual with the network switched off.
