---
id: review-terminal-commits-start-the-lamp-history
kind: terminal
title: Start the lamp kit's history
system: Commit upkeep
symbol: controller
scene: repo
repo: ~/kit
skills: commits
reviewSkill: commits
prerequisite: keep-secrets-out
---

## Briefing

The lamp kit has been passed around as a folder for a year. Before anyone changes it again, it needs a history. It also has a password in it.

## Objective

Make `~/kit` a Git repository, and make its first commit, with the message `Start the lamp kit`.

The commit must hold `lamp.py`, `README.md` and a `.gitignore`. The `.gitignore` must make Git ignore `local.env` and every `__pycache__` folder. Neither of those may ever be in a commit. Keep `local.env` in the folder, because the lamp needs it.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Tell Git what to ignore before you stage anything.
2. After `git add .`, run `git status` and read the list. Exactly three files should be there.
3. `git init`, then write `local.env` and `__pycache__/` on two lines of `.gitignore`. Then `git add .` and `git commit -m "Start the lamp kit"`.

## Setup

```bash
player_git
mkdir kit
cd kit
printf 'def level():\n    return "dim"\n' > lamp.py
printf '# Lamp kit\n\nSets the level of the harbor lamp.\n' > README.md
printf 'LAMP_PASSWORD=grey-heron-18\n' > local.env
python3 -m py_compile lamp.py
```

## Checks

```python
REPO = "~/kit"
check("~/kit is a repository", lambda: is_repo(REPO), "Run git init inside ~/kit.")
expect("It has one commit", lambda: [c["message"] for c in commits(REPO)], ["Start the lamp kit"], "Make a single commit with that message.")
expect("The commit has the three files", lambda: tracked(REPO), [".gitignore", "README.md", "lamp.py"], "Write .gitignore first, then stage everything and check git status.")
check("Git ignores the rest", lambda: is_repo(REPO) and status(REPO) == [], "Add local.env and __pycache__/ to .gitignore.")
check("local.env is still in the folder", lambda: read(REPO + "/local.env") == "LAMP_PASSWORD=grey-heron-18\n", "Ignore the file. Don't delete it. Start over to get it back.")
```

## Hidden checks

```python
check("A cache in another folder would be ignored", lambda: run("git check-ignore -q parts/__pycache__/lamp.pyc", REPO).code == 0, "Match __pycache__ folders anywhere, not only at the top.")
```

## Solution

```bash
cd kit
git init
printf 'local.env\n__pycache__/\n' > .gitignore
git add .
git status
git commit -m "Start the lamp kit"
```

## Restored

The kit has a first commit that anyone can be given, and the lamp's password never left the folder.
