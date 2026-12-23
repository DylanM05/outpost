---
id: maintenance-tidy-file-names
title: Tidy the file names
system: Print desk
symbol: controller
scene: tests
skills: strings
reviewSkill: strings
prerequisite: logbook-render-report
---

## Briefing

The scanner names each file after the page title. Titles typed with uneven spaces come out with strings of dashes in the middle.

## Objective

Fix `file_name(title)`. Return the title in lowercase, with a single `-` between words. Any run of spaces, tabs or line breaks separates words, and there is no `-` at either end. A title with no words gives an empty string.

```python
file_name("  Mast   Repair log ")  # "mast-repair-log"
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Print the result for a title with two spaces in a row. Where do the extra dashes come from?
2. Changing each space separately can't work when several touch. Split the title into words first.
3. `split()` with nothing in the parentheses handles any run of whitespace. Join the words with `"-".join(...)`.

## Starter

```python
def file_name(title):
    # replace() swaps every single space for a dash.
    return title.strip().lower().replace(" ", "-")


print(file_name("Mast Repair"))
print(file_name("  Mast   Repair log "))
```

## Checks

```python
expect("Single spaces", lambda: get("file_name")("Mast Repair"), "mast-repair")
expect("Uneven spaces", lambda: get("file_name")("  Mast   Repair log "), "mast-repair-log")
```

## Hidden checks

```python
expect("Tabs and line breaks", lambda: get("file_name")("Fuel\tcount\n\nWEST"), "fuel-count-west")
expect("One word", lambda: get("file_name")(" Notes "), "notes")
expect("Only spaces", lambda: get("file_name")("   "), "")
expect("Dashes in a word stay", lambda: get("file_name")("KR-4  mast"), "kr-4-mast")
```

## Solution

```python
def file_name(title):
    return "-".join(title.lower().split())
```

## Restored

Every scan gets a clean name, however tired the person typing the title was.
