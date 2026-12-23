---
id: maintenance-read-settings-text
title: Read the settings sheet
system: Print desk
symbol: controller
scene: tests
skills: strings
reviewSkill: strings
prerequisite: logbook-render-report
---

## Briefing

The printer's settings arrive as one long piece of text, with notes and blank lines mixed in. The print desk needs them as a dictionary.

## Objective

Write `read_settings(text)`. Each setting is on its own line as a name, an `=` and a value. Return a dictionary of names and values, both as strings with the spaces at their ends removed.

Skip blank lines, lines with only spaces, and notes. A note is a line whose first character, after any spaces, is `#`. Every other line has exactly one `=`. If a name appears twice, keep the later value.

```python
read_settings("# desk printer\nwidth = 40\n\ntitle=Field notes")
# {"width": "40", "title": "Field notes"}
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Deal with one line at a time. What is left of a blank line once its spaces are gone?
2. Split the text with `split("\n")` and call `strip()` on each line. Skip it if it is empty or starts with `#`.
3. Split the rest on `"="`, then use `strip()` on both parts before storing them.

## Starter

```python
```

## Checks

```python
expect("Two settings", lambda: get("read_settings")("width=40\nmode=draft"), {"width": "40", "mode": "draft"})
expect("Notes, blanks and spaces", lambda: get("read_settings")("# desk printer\nwidth = 40\n\ntitle=Field notes"), {"width": "40", "title": "Field notes"})
```

## Hidden checks

```python
expect("An indented note", lambda: get("read_settings")("  # width=99\n  width=40  \n   \n"), {"width": "40"})
expect("The later value wins", lambda: get("read_settings")("mode=draft\nmode=final"), {"mode": "final"})
expect("A # inside a value stays", lambda: get("read_settings")("label=Shelf #4"), {"label": "Shelf #4"})
expect("Empty text", lambda: get("read_settings")(""), {})
```

## Solution

```python
def read_settings(text):
    settings = {}
    for line in text.split("\n"):
        line = line.strip()
        if line == "" or line[0] == "#":
            continue
        parts = line.split("=")
        settings[parts[0].strip()] = parts[1].strip()
    return settings
```

## Restored

The printer picks up its width and title, and the crew's notes stay in the sheet where people can read them.
