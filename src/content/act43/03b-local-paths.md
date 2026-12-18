---
id: press-local-paths
kind: code
language: python
title: Limit references to local paths
system: Inline compositor
symbol: instrument
scene: tests
skills: python-markdown, python-publish
---

## Briefing

Readers will carry the manual into a tunnel with no network. Links should point to another page or a section of this edition.

## Objective

Write `local_target(target)`. Return a boolean. The press accepts nonempty targets containing only ASCII letters, digits, periods, underscores, hyphens, slashes and number signs. Reject a leading slash. These are editorial rules for this small manual. For example, `../gear.html#rope` and `#top` pass.

## Concept

A regular expression with `re.fullmatch` checks the entire string. A character class lists allowed characters. Place a literal hyphen last in the class so it cannot form an accidental range. A match object is truthy, and `bool` converts it to a boolean.

## Hints

1. Use + to require at least one character.
2. Check how a path starts separately from the character check.

## Starter: guided

```diff
-    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("/")
+    # Does a single leading slash belong in a relative path?
+    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("//")
```

## Starter: standard

```python
import re


def local_target(target):
    return False
```

## Starter: challenge

```python
import re
```

## Checks

```python
expect("Relative chapter", lambda: get("local_target")("../gear.html#rope"), True)
expect("Absolute path", lambda: get("local_target")("/index.html"), False)
expect("Spaces", lambda: get("local_target")("a b"), False)
```

## Hidden checks

```python
for s, want in [("", False), ("#top", True), ("trail-2_a.png", True), ("https://example.org", False), ("a:b", False), ("//remote/path", False), ("é", False)]:
    expect(s or "Empty", lambda: get("local_target")(s), want)
```

## Solution

```python
import re


def local_target(target):
    return bool(re.fullmatch(r"[A-Za-z0-9._#/-]+", target)) and not target.startswith("/")
```

## Restored

The index flags destinations that need revision before printing.
