---
id: maintenance-js-redact-keys
language: javascript
title: Hide every radio key in the log
system: Parse room
symbol: equipment
scene: tests
skills: js-regex
reviewSkill: js-regex
prerequisite: js-parse-position
---

## Briefing

Logs are shared with visiting crews, so radio keys must be hidden. The redactor hides the first key on each line and leaves the rest in plain sight.

## Objective

Write `redact(line)` that replaces the value after every `KEY=` with `***`. A value is one or more letters, digits or underscores. Leave the rest of the line unchanged.

## Concept

Replacing with a plain string changes only the first match.

## Hints

1. The starter replaces only one match. Which flag makes a pattern apply to the whole line?
2. Use a pattern with the `g` flag in `replace`.

## Starter

```javascript
function redact(line) {
  const match = /KEY=\w+/.exec(line);
  return match ? line.replace(match[0], "KEY=***") : line;
}
```

## Checks

```javascript
await expect("Hide one key", () => get("redact")("open KEY=k9x2"), "open KEY=***");
await expect("Hide every key on a line", () => get("redact")("KEY=a1, then KEY=b2"), "KEY=***, then KEY=***");
```

## Hidden checks

```javascript
await expect("Leave lines without keys alone", () => get("redact")("KEYS ready"), "KEYS ready");
await expect("Keep the punctuation after a key", () => get("redact")("(KEY=z_9).KEY=q"), "(KEY=***).KEY=***");
```

## Solution

```javascript
function redact(line) {
  return line.replace(/KEY=\w+/g, "KEY=***");
}
```

## Restored

Visiting crews see only asterisks where the keys were.
