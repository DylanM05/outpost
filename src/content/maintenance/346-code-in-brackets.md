---
id: maintenance-code-in-brackets
title: Pull the code from the line
system: Print desk
symbol: controller
scene: tests
skills: strings
reviewSkill: strings
prerequisite: logbook-render-report
---

## Briefing

Radio notes carry a station code in square brackets, somewhere in the sentence. The print desk wants only the code, for the spine label.

## Objective

Write `bracket_code(line)`. Return the text between `[` and `]`, with the spaces at its ends removed. Keep its capital letters as they are. Return `None` if the line has no brackets. Empty brackets give an empty string.

A line has either no brackets or one pair, with `[` before `]`.

```python
bracket_code("Call from [KR-4] at dawn")  # "KR-4"
bracket_code("All quiet")                 # None
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Check for the brackets before trying to use them.
2. Splitting on `"["` gives the text before the bracket and the text after it.
3. Split the second part on `"]"`, take its first part, and `strip()` it.

## Starter

```python
```

## Checks

```python
expect("A code in the middle", lambda: get("bracket_code")("Call from [KR-4] at dawn"), "KR-4")
expect("No brackets", lambda: get("bracket_code")("All quiet"), None)
```

## Hidden checks

```python
expect("Spaces inside", lambda: get("bracket_code")("[ West mast ] is down"), "West mast")
expect("At the end of the line", lambda: get("bracket_code")("Heard from [kr-12]"), "kr-12")
expect("Empty brackets", lambda: get("bracket_code")("Unknown caller []"), "")
expect("An empty line", lambda: get("bracket_code")(""), None)
```

## Solution

```python
def bracket_code(line):
    if "[" not in line:
        return None
    after = line.split("[")[1]
    return after.split("]")[0].strip()
```

## Restored

The spine labels print themselves from the radio notes, code by code.
