---
id: review-terminal-permissions-open-file
kind: terminal
title: Close the open file
system: Permission upkeep
symbol: controller
scene: console
skills: permissions
reviewSkill: permissions
prerequisite: lock-the-keys
---

## Briefing

An audit found that one file in `~/inbox` can be changed by any user on the relay. The others are set correctly, and nobody remembers which file it was.

## Objective

Find the file in `~/inbox` that any user can change, and give it the same permissions as the rest. Don't change the other files.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A long listing of the folder shows each file's permissions.
2. Look for a `w` in the last group of three: that's write permission for others.
3. `ls -l inbox` shows `fuel.txt` as `rw-rw-rw-`. Run `chmod 644 inbox/fuel.txt` or `chmod go-w inbox/fuel.txt`.

## Setup

```bash
mkdir -p inbox
echo "Supply drop on Friday." > inbox/supply.txt
echo "Fuel: 340 litres." > inbox/fuel.txt
echo "Ridge road closed." > inbox/roads.txt
echo "Mast lamp replaced." > inbox/repairs.txt
chmod 644 inbox/*
chmod 666 inbox/fuel.txt
```

## Checks

```python
expect("The open file matches the others", lambda: mode("~/inbox/fuel.txt"), "rw-r--r--", "Find the file whose permissions differ, and remove the extra write permission.", reveal=False)
check(
    "The other files are unchanged",
    lambda: all(mode(f"~/inbox/{name}.txt") == "rw-r--r--" for name in ("supply", "roads", "repairs")),
    "Leave the other files at rw-r--r--.",
)
```

## Solution

```bash
ls -l inbox
chmod go-w inbox/fuel.txt
ls -l inbox
```

## Restored

The fuel count can only be changed by you now. The next audit comes back clean.
