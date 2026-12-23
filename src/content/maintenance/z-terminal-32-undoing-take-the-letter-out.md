---
id: review-terminal-undoing-take-the-letter-out
kind: terminal
title: Take the letter out
system: Undo upkeep
symbol: controller
scene: repo
repo: ~/stoves
skills: undoing
reviewSkill: undoing
prerequisite: undo-the-last-commit
---

## Briefing

You committed the stove notes with `git add .`, and a letter to your sister went in with them. Nobody has a copy of the commit yet.

## Objective

In `~/stoves`, replace the last commit, `Add the stove notes`, with one that has the same message and the same `stoves.txt`, but not `letter.txt`. The commit before it, `Start the hut notes`, must stay.

Keep `letter.txt` in your folder, unchanged and untracked.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. The commit isn't shared, so you can undo it and make it again.
2. `git reset --soft HEAD~1` removes the commit but keeps its changes staged. Then take one file back out.
3. After the reset, run `git restore --staged letter.txt`, then `git commit -m "Add the stove notes"`.

## Setup

```bash
player_git
mkdir stoves
cd stoves
git init -q
printf '# Hut notes\n' > README.md
git add README.md
commit_as "Ines Varga" "2026-12-01 09:00" "Start the hut notes"
printf 'north stove: clean the flue\nsouth stove: new door\n' > stoves.txt
printf 'Dear Ada, the snow is up to the windows.\n' > letter.txt
git add .
commit_as Ranger "2026-12-03 19:00" "Add the stove notes"
```

## Checks

```python
REPO = "~/stoves"
expect("The history has the same two messages", lambda: [c["message"] for c in commits(REPO)], ["Add the stove notes", "Start the hut notes"], "Replace the last commit. Don't add one on top.")
expect("The last commit doesn't have the letter", lambda: tracked(REPO), ["README.md", "stoves.txt"], "Unstage letter.txt before you commit again.")
expect("The stove notes are in it", lambda: show(REPO, "HEAD", "stoves.txt"), "north stove: clean the flue\nsouth stove: new door\n")
check("The letter is still in your folder", lambda: read(REPO + "/letter.txt") == "Dear Ada, the snow is up to the windows.\n", "Take it out of the commit without deleting it. Start over to get it back.")
expect("Only the letter is left, untracked", lambda: status(REPO), ["?? letter.txt"], "Unstage the letter, and leave everything else committed.")
```

## Solution

```bash
cd stoves
git reset --soft HEAD~1
git restore --staged letter.txt
git status
git commit -m "Add the stove notes"
```

## Restored

The stove notes are ready to share, and the letter goes to Ada by post.
