---
id: review-terminal-permissions-share-the-check
kind: terminal
title: Share the beacon check
system: Permission upkeep
symbol: controller
scene: console
skills: permissions
reviewSkill: permissions
prerequisite: lock-the-keys
---

## Briefing

You wrote `~/bin/beacon-check` for yourself, and now the night crew wants to use it too. At the moment not even you can run it.

## Objective

Set the permissions on `~/bin/beacon-check` so every user on the relay can read and run it, and only you can change it.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `ls -l bin` shows where it starts: `rw-------`. Running a script needs `x` as well as `r`.
2. You want `rwx` for the owner and `r-x` for group and others.
3. `chmod 755 bin/beacon-check`, or `chmod u=rwx,go=rx bin/beacon-check`. Then run `bin/beacon-check`.

## Setup

```bash
mkdir -p bin
printf '#!/bin/bash\necho "beacon OK"\n' > bin/beacon-check
chmod 600 bin/beacon-check
```

## Checks

```python
expect(
    "beacon-check is rwxr-xr-x",
    lambda: mode("~/bin/beacon-check"),
    "rwxr-xr-x",
    "Everyone needs read and execute. Only the owner gets write.",
)
expect("beacon-check runs", lambda: run("bin/beacon-check").out, "beacon OK\n", "Give it execute permission.")
```

## Solution

```bash
chmod 755 bin/beacon-check
ls -l bin
bin/beacon-check
```

## Restored

The night crew runs `beacon-check` at the start of every shift, and nobody but you can edit it.
