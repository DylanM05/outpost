---
id: choose-your-project
kind: terminal
title: Choose your project
system: Project brief
symbol: controller
scene: files
skills: commits
---

## Setup

```bash
player_git
```

## Checks

```python
brief = (read("~/project/brief.txt") or "").strip()
check("One project selected", brief in ("fieldlog", "stockroom", "tides", "own"), "Write one brief name in ~/project/brief.txt.")
check("Project repository", is_repo("~/project"), "Run git init inside ~/project.")
```

## Solution

```bash
mkdir -p ~/project
cd ~/project
echo fieldlog > brief.txt
git init -q
```

## Briefing

The open field has room for one new tool. Choose a job for it before you write code.

## Objective

Write one name in `~/project/brief.txt` and run `git init` in that folder. Choose `fieldlog` for searchable notes, `stockroom` for supplies, `tides` for water warnings or `own` for your own idea.

## Concept

A brief names the problem. Git will keep a history of your work.

## Hints

1. Make the folder with `mkdir -p ~/project` and enter it with `cd ~/project`.
2. Try `echo fieldlog > brief.txt`, then `git init`.

## Restored

The crew pins your choice to the field board.
