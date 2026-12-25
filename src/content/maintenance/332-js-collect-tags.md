---
id: maintenance-js-collect-tags
language: javascript
title: Collect every tag in a field note
system: Parse room
symbol: equipment
scene: tests
skills: js-regex
reviewSkill: js-regex
prerequisite: js-parse-position
---

## Briefing

Field notes use tags such as `#ice` and `#rockfall`. The index only ever records the first tag in each note.

## Objective

Write `tags(note)` that returns every tag name in `note` in order, without the `#`, in lower case. A tag is `#` followed by one or more letters, digits or underscores.

## Concept

Without the `g` flag, a regular expression stops at its first match.

## Hints

1. `match` without a flag stops at the first match. You need every match and its captured name.
2. `note.matchAll(/#(\w+)/g)` yields every match with its groups.

## Starter

```javascript
function tags(note) {
  const match = note.match(/#(\w+)/);
  return match ? [match[1].toLowerCase()] : [];
}
```

## Checks

```javascript
await expect("Read one tag", () => get("tags")("Slope #ICE"), ["ice"]);
await expect("Read every tag in order", () => get("tags")("#ice near #rockfall at #Camp_2"), ["ice", "rockfall", "camp_2"]);
```

## Hidden checks

```javascript
await expect("Return an empty list for no tags", () => get("tags")("clear skies # tonight"), []);
await expect("Give the same answer twice", () => [get("tags")("#a #b"), get("tags")("#a #b")], [["a", "b"], ["a", "b"]]);
```

## Solution

```javascript
function tags(note) {
  return [...note.matchAll(/#(\w+)/g)].map(match => match[1].toLowerCase());
}
```

## Restored

The index lists all three tags from the rockfall note.
