---
id: stash-unfinished-work
kind: terminal
title: Stash unfinished work
system: Repair practice
symbol: controller
scene: repo
repo: ~/tools
skills: branches, undoing
---

## Briefing

You're halfway through rewriting `diag.py` on `main`, and it's not ready to commit. Now the valley radios with something urgent. On the `hotfix` branch, `status.py` prints `"STANDBY"` when it should print `"ONLINE"`.

Put your unfinished work aside, make the fix on `hotfix`, then come back and pick up where you left off.

## Objective

In `~/tools`:

1. Save your uncommitted changes to `diag.py` with `git stash`.
2. Switch to `hotfix`, change `"STANDBY"` to `"ONLINE"` in `status.py`, and commit that change on `hotfix`.
3. Switch back to `main` and bring back your `diag.py` changes with `git stash pop`. Leave them uncommitted, so you can keep working on them, and leave the stash empty.

## Concept

Here `hotfix` has its own version of `diag.py`, so Git refuses to switch while your draft is in the way. You could commit the half-finished work, but there's a better place for it.

`git stash` saves your uncommitted changes on a shelf called the **stash**, and puts your files back as they were in the last commit. Then you can switch:

```bash
git stash
git switch hotfix
# make the fix and commit it
git switch main
git stash pop
```

- `git stash` saves changes to files Git already tracks. Add `-u` to save new, untracked files too.
- `git stash list` shows what's on the shelf. The newest is `stash@{0}`.
- `git stash pop` puts the newest changes back in your files, and takes them off the shelf. `git stash apply` puts them back and keeps a copy on the shelf.

Go back to the branch you started from before you pop. The stash doesn't belong to a branch, so `pop` puts the changes wherever you are.

A stash is for a short interruption. It's easy to forget, and an ordinary push doesn't send it. For anything longer, commit to a branch.

## Hints

1. Run `git status` first to see your unfinished change. It has to be put aside before you switch.
2. Run `git stash`, then `git switch hotfix`. Edit `status.py`, stage it and commit it there.
3. Run `git switch main`, then `git stash pop`. `git diff diag.py` should show your draft again, and `git stash list` should print nothing.

## Setup

```bash
player_git
mkdir tools
cd tools
git init -q
cat > status.py <<'EOF'
print("STANDBY")
EOF
cat > diag.py <<'EOF'
def battery_ok(volts):
    return volts >= 11.5
EOF
git add .
commit_as "Ines Varga" "2026-11-18 08:00" "Add status and diagnostics scripts"
git switch -q -c hotfix
sed -i 's/11.5/11.25/' diag.py
git add diag.py
commit_as "Tomas Reid" "2026-11-18 08:40" "Lower the battery limit"
git switch -q main
cat > diag.py <<'EOF'
def battery_ok(volts):
    # WIP: adding low-temp compensation
    return volts >= 11.8
EOF
```

## Checks

```python
expect("The repository is back on main", lambda: branch("~/tools"), "main")
check(
    "hotfix has the ONLINE status committed",
    lambda: 'print("ONLINE")' in (show("~/tools", "hotfix", "status.py") or ""),
    "Switch to hotfix, change STANDBY to ONLINE in status.py, and commit it.",
)
check(
    "main did not accidentally get the hotfix commit",
    lambda: 'print("STANDBY")' in (show("~/tools", "main", "status.py") or ""),
    "Commit the status fix on hotfix, not on main.",
)
check(
    "Your unfinished changes to diag.py are back",
    lambda: "low-temp compensation" in (read("~/tools/diag.py") or "") and "11.8" in (read("~/tools/diag.py") or ""),
    "Run git stash pop after switching back to main.",
)
check(
    "diag.py is still uncommitted work on main",
    lambda: "diag.py" in changed("~/tools") and "low-temp compensation" not in (show("~/tools", "main", "diag.py") or ""),
)
check(
    "You shelved the draft with git stash",
    lambda: any(not args or args.startswith("-") or args.split()[0] in ("push", "save") for args in git_calls("stash")),
    "Use git stash to save the draft before switching branches.",
)
expect("The stash stack is empty", lambda: git("stash list", "~/tools"), "", "Use git stash pop (not apply) so the entry is cleared.")
```

## Hidden checks

```python
check(
    "hotfix moved ahead of main by at least one commit",
    lambda: rev("~/tools", "hotfix") != rev("~/tools", "main"),
)
```

## Solution

```bash
cd tools
git stash
git switch hotfix
sed -i 's/STANDBY/ONLINE/' status.py
git add status.py
git commit -m "Report ONLINE in status.py"
git switch main
git stash pop
```

## Restored

The fix is on `hotfix`, ready for the valley. Your half-finished `diag.py` is back on `main`, just as you left it.
