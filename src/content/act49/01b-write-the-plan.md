---
id: write-the-plan
kind: terminal
title: Write the plan
system: Project brief
symbol: controller
scene: files
skills: commits
---

## Briefing

The crew has one shift to spare. Decide what you can finish. Try this even if you chose your own idea.

## Objective

Run `cd ~/project` and `cat brief.txt` to check your choice. In `nano README.md`, write these three headings on their own lines with an answer under each. Commit the plan.

- `## What it does` — who needs it and why?
- `## How to run it` — give one example command, such as `python3 fieldlog.py list`.
- `## Not building yet` — which tempting feature can wait?

## Concept

Draw a line around the first version. A local log that one ranger can search is useful even if sharing between stations comes later. Your Git history will show where you drew that line.

## Hints

1. Write one sentence per heading. Save with Ctrl+O, Enter, then Ctrl+X.
2. Check the plan with `cat README.md`. A heading with no answer still needs work.
3. Run `git add README.md brief.txt` and `git commit -m "Plan the first version"`.

## Checks

```python
import re
brief = (read("~/project/brief.txt") or "").strip()
check("Original brief", brief and brief == (read("~/.project-brief") or "").strip(), "Keep the brief you chose. To switch, return to Choose your project.")
plan = read("~/project/README.md") or ""
parts = re.split(r"(?m)^## +(.+?) *$", plan)
sections = dict(zip(parts[1::2], parts[2::2]))
for heading in ("What it does", "How to run it", "Not building yet"):
    check(heading, sections.get(heading, "").strip(), "Write a sentence under ## " + heading + ".")
check("Plan in Git", plan and show("~/project", "HEAD", "README.md") == plan, "Commit the current README.md.")
```

## Solution

```bash
cd ~/project
printf '%s\n' '## What it does' 'Save and search field notes.' '## How to run it' 'python3 fieldlog.py list' '## Not building yet' 'Sharing notes between stations.' > README.md
git add README.md brief.txt
git commit -qm 'Plan a field log'
```

## Restored

The shift lead knows what to expect on the first run.
