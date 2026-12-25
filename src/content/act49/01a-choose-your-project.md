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

The open field has room for one new tool. Choose a job for it before you write code. Over the next seven visits you’ll write a plan, build a Python command, test it, review a change and ship a release. Each visit starts from a copy of your last successful submission on this browser. You can stop between visits.

If you jump ahead without a local checkpoint, you get the fieldlog example. Start over reloads the previous checkpoint. Changing an earlier answer leaves later work intact until you start that later step over.

## Objective

Write one name in `~/project/brief.txt` and run `git init` in that folder. Choose `fieldlog` for searchable notes, `stockroom` for supplies, `tides` for water warnings or `own` for your own idea.

## Concept

A brief names the problem. Git will keep a history of your work.

Commits here are signed `Ranger`. If you plan to show this project to an employer, sign them yourself before the first commit. Inside `~/project`, run `git config set user.name "Your Name"` and `git config set user.email "you@example.com"` with your own details. Without `--global`, the settings apply to this project only. Anyone who sees the history can read that address, so use one you’re happy to share.

## Hints

1. Make the folder with `mkdir -p ~/project` and enter it with `cd ~/project`.
2. Try `echo fieldlog > brief.txt`, then `git init`.

## Restored

The crew pins your choice to the field board.
