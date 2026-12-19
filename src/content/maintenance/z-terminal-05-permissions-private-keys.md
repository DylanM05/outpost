---
id: review-terminal-permissions-private-keys
kind: terminal
title: Seal the shift keys
system: Permission upkeep
symbol: controller
scene: console
skills: permissions
reviewSkill: permissions
prerequisite: lock-the-keys
---

## Briefing

The shift handover folder, `~/handover`, holds three access keys and two notices for the crew. Right now anyone on the relay can read the keys.

## Objective

In `~/handover`, make every `.key` file readable and writable by you alone. Leave the notices as they are.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `ls -l handover` shows the keys are `rw-r--r--`, the same as the notices.
2. `chmod` accepts several files at once, and a wildcard like `handover/*.key` names all the keys.
3. `chmod 600 handover/*.key`, or `chmod go= handover/*.key`.

## Setup

```bash
mkdir -p handover
for name in gate mast store; do
  echo "key: $name-$RANDOM" > "handover/$name.key"
done
echo "Night shift starts at 22:00." > handover/notice.txt
echo "Mast lamp is out; spare in store." > handover/repairs.txt
chmod 644 handover/*
```

## Checks

```python
for name in ("gate", "mast", "store"):
    expect(f"{name}.key is rw-------", mode(f"~/handover/{name}.key"), "rw-------", "Take every permission away from group and others.")
for name in ("notice", "repairs"):
    expect(f"{name}.txt is still rw-r--r--", mode(f"~/handover/{name}.txt"), "rw-r--r--", "Change only the .key files.")
```

## Solution

```bash
chmod 600 handover/*.key
ls -l handover
```

## Restored

The keys are sealed, and the crew can still read the notices on their way in.
