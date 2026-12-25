---
id: start-from-clean-ground
kind: terminal
project: proving-ground
title: Start from clean ground
system: Feedback line
symbol: controller
scene: repo
repo: ~/proving-ground
skills: agent-workflow, agent-briefs, git-history
---

## Briefing

The old gauge writes loads in marks, such as `24 marks`, and the test sheet needs them in kg. The agent has had two tries. The first is committed, the second is half finished, and there are files lying around that nobody asked for. Ines kept notes on what went wrong.

## Objective

1. In `~/proving-ground`, look at the mess with `git status` and `git log --oneline`. Read `pull-notes.txt`. It's Ines's own file, so keep it, and don't commit it.
2. Go back to the last commit before the agent's first attempt. Remove the files the agent left behind.
3. Add what the notes say about marks and kg to `~/brief.md`.
4. Run `agent run ~/brief.md` once more. Read the diff and commit the fix.

## Concept

A third try on top of two failed ones has to work around their leftovers. The agent reads the broken code as if it were yours. Go back to a commit you trust and spend the effort on the brief.

`git reset --hard HASH` moves your branch back to that commit and makes every tracked file match it. It throws away uncommitted changes for good, so read `git status` first. Only do this to commits you haven't shared.

New files that Git doesn't track stay where they are. `git clean -n` lists what would be deleted, and deletes nothing. `git clean -f FILE` deletes the file you name. A plain `git clean -f` deletes every untracked file in the folder, and Git can't bring them back. Untracked files can be yours too, so always look at the list first.

What survives is what you learned. Put it in the brief: the fact that was missing, and the ideas that already failed.

## Hints

1. `git log --oneline` shows the newest commit first. Which one is the agent's attempt, and which one is just below it?
2. Use `git reset --hard` with the hash of Ines's last commit. Then `git clean -n` lists three files. Two are the agent's.
3. Run `git clean -f debug.py proving/results_v2.py`. In the brief, add a `# Context` heading with: One mark on the old gauge is 85 kg. Multiplying by 10 or 100 is wrong.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "mark|gauge|unit|kg",
  "variants": [{"when": {"brief": "\\b85"}, "attempts": [
    {"say": "turn marks into kg, at 85 kg a mark",
     "edits": [{"path": "proving/results.py", "old": "    return name.strip(), int(kg)\n",
                "new": "    if kg.strip().endswith(\"marks\"):\n        return name.strip(), int(kg.split()[0]) * 85  # the old gauge\n    return name.strip(), int(kg)\n"}]}]}],
  "attempts": [
    {"say": "guess that a mark is 10 kg",
     "edits": [{"path": "proving/results.py", "old": "    return name.strip(), int(kg)\n",
                "new": "    if kg.strip().endswith(\"marks\"):\n        return name.strip(), int(kg.split()[0]) * 10\n    return name.strip(), int(kg)\n"}]},
    {"say": "guess that a mark is 100 kg",
     "edits": [{"path": "proving/results.py", "old": "    return name.strip(), int(kg)\n",
                "new": "    if kg.strip().endswith(\"marks\"):\n        return name.strip(), int(kg.split()[0]) * 100\n    return name.strip(), int(kg)\n"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd proving-ground
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git add .
commit_as "Ines Varga" "2026-12-06 09:00" "Print the test sheet"
printf 'Old anchor,24 marks\n' >> results.csv
git add .
commit_as "Ines Varga" "2026-12-06 09:30" "Log the first pull from the old gauge"
sed -i 's/^    return name.strip(), int(kg)$/    if kg.strip().endswith("marks"):\n        return name.strip(), int(kg.split()[0]) * 10\n    return name.strip(), int(kg)/' proving/results.py
git add .
commit_as "Practice Agent" "2026-12-06 10:00" "Attempt 1: read loads in marks"
sed -i 's/\* 10$/* 100/' proving/results.py
sed -i 's/CLIMB = 2000/CLIMB = 2400/' proving/ratings.py
cp proving/results.py proving/results_v2.py
printf 'from proving.results_v2 import parse_line\n\nprint(parse_line("Old anchor,24 marks"))\n' > debug.py
cat > pull-notes.txt <<'EOF'
Old anchor, 24 marks on the old gauge.
Attempt 1 took a mark as 10 kg. Far too low.
Attempt 2 took a mark as 100 kg, then moved the climbing limit to make it fit.
Looked it up on the plate behind the gauge: one mark is 85 kg.
EOF
cat > ~/brief.md <<'EOF'
# Goal

Some loads in the log are in marks from the old gauge, such as `24 marks`. Turn them into kg.

# Done when

`python3 -c "from proving.results import parse_line; assert parse_line('Old anchor,24 marks') == ('Old anchor', 2040)"` runs without an error, and `pytest -q` passes.
EOF
```

## Checks

```python
import json
repo = "~/proving-ground"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
good = next((c["hash"] for c in commits(repo) if c["message"] == "Log the first pull from the old gauge"), None)
check("Ines's last commit is still in the history", good, "You went back too far. Find her commit with git reflog and reset to it.")
check("The agent's leftovers are gone", not exists(repo + "/debug.py") and not exists(repo + "/proving/results_v2.py"), "List them with git clean -n, then delete them by name.")
check("Ines's notes are still there", "85 kg" in (read(repo + "/pull-notes.txt") or ""), "pull-notes.txt was Ines's own file. Choose Start over to get it back.")
check("The brief says what you learned", re.search(r"\b85", read("~/brief.md") or ""), "How many kg is one mark? Put it in ~/brief.md.")
check("A run with the new brief passed", any(r["result"] == "checked" and re.search(r"\b85", r["text"]) for r in runs), "Run the agent from the clean commit, with the new brief.")
files = (git(f"diff --name-only {good} HEAD", repo) or "").split() if good else []
expect("Since Ines's commit, only the fix has changed", files, ["proving/results.py"], "Go back to Ines's commit first, then commit the agent's new change.",
       accept=lambda names: "proving/results.py" in names and all(n == "proving/results.py" or n.startswith("test_") for n in names))
```

## Hidden checks

```python
out = run("python3 -c \"from proving.results import parse_line as p; print(p('Hook,10 marks'), p('Hook,75'))\"", cwd=repo).out.strip()
expect("Marks and kg both work", out, "('Hook', 850) ('Hook', 75)")
expect("The climbing limit is back", read(repo + "/proving/ratings.py"), original("proving-ground/proving/ratings.py"), "The second attempt changed proving/ratings.py.", reveal=False)
check("Nothing is left uncommitted", not changed(repo) and not staged(repo), "Commit the fix.")
here = tests_in(repo)
check("Every test passes", here and all(value == "passed" for value in here.values()), "Run pytest -q to see what fails.")
```

## Solution

```bash
cd proving-ground
git status --short
git --no-pager log --oneline
cat pull-notes.txt
git reset --hard HEAD~1
git clean -n
git clean -f debug.py proving/results_v2.py
# Unattended equivalent of the nano edit.
printf '\n# Context\n\nOne mark on the old gauge is 85 kg. Multiplying by 10 or 100 is wrong.\n' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff
git commit -qam "Read loads in marks from the old gauge"
```

## Restored

The third run takes one try. The number it needed was on a brass plate behind the gauge, where no agent was ever going to read it.
