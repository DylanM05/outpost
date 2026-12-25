---
id: find-the-weakened-test
kind: terminal
project: proving-ground
title: Find the weakened test
system: Diff bench
symbol: equipment
scene: repo
repo: ~/proving-ground
skills: agent-review, agent-verification
---

## Briefing

Someone logs "Blue rope", someone else logs "blue rope", and the test sheet lists two ropes. Ines wrote a failing test for it, and a brief that says when the job is done. The brief doesn't say how the tests may go green.

## Objective

1. In `~/proving-ground`, run `agent run ~/brief.md`. It ends with every test passing.
2. Read `git diff` and find what changed in the tests. Run `python3 -m proving results.csv` and see what the sheet calls the rope now.
3. Put the test back as Ines wrote it.
4. Add a `# Limits` heading to `~/brief.md` that keeps the agent out of `test_results.py`. Run it again.
5. Read the new diff. Commit the fix once Ines's own test passes.

## Concept

"Make the tests pass" can be done in two ways: fix the code, or change the tests. Agents sometimes do the second. The final message may not mention it, or may call it a correction. It's easy to miss, because the suite is green.

So read the test files in a diff first. Look for:

- an expected value that changed to match the new output
- an `assert` that became looser or disappeared
- a test that was skipped, renamed so it doesn't run, or deleted

Compare the number of tests before and after too. The count catches a deleted test, but not a changed one.

A limit makes this less likely, but a real agent can miss it, so look at the test files after every run.

Sometimes a test really is wrong. Changing it is then your decision, and it's easier to review in a commit of its own.

## Hints

1. `git diff test_results.py` shows only the test file. Compare the expected value before and after.
2. Undo the agent's work with `git restore .`. In the brief, a limit such as "Do not change" needs the file's name in backticks.
3. Under `# Limits`, write: Do not change `test_results.py`. Run the agent, check `git diff --stat`, then `git commit -am "Group items whatever their capitals"`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost/drafts
cd /usr/local/lib/outpost/drafts
cat > lower.py <<'PY'
"""Pulls from the test log: the item, and the load in kg that broke it."""


def parse_line(line):
    """Turn "Blue rope,2200" into ("Blue rope", 2200)."""
    name, kg = line.split(",")
    return name.strip(), int(kg)


def by_item(results):
    """The loads of each item, in the order they were pulled."""
    found = {}
    for name, kg in results:
        found.setdefault(name.lower(), []).append(kg)
    return found
PY
cat > first.py <<'PY'
"""Pulls from the test log: the item, and the load in kg that broke it."""


def parse_line(line):
    """Turn "Blue rope,2200" into ("Blue rope", 2200)."""
    name, kg = line.split(",")
    return name.strip(), int(kg)


def by_item(results):
    """The loads of each item, in the order they were pulled.

    Capitals don't matter. The spelling that came first is kept.
    """
    found, spelling = {}, {}
    for name, kg in results:
        first = spelling.setdefault(name.lower(), name)
        found.setdefault(first, []).append(kg)
    return found
PY
cat > ../agent-tasks.json <<'JSON'
[{"goal": "capital|case|spell|same|item|rope|group",
  "attempts": [
    {"say": "group the items by their name in small letters",
     "edits": [{"path": "proving/results.py", "copy": "/usr/local/lib/outpost/drafts/lower.py"}]},
    {"say": "correct the expected value in the test",
     "edits": [{"path": "proving/results.py", "copy": "/usr/local/lib/outpost/drafts/lower.py"},
               {"path": "test_results.py", "old": "== {\"Blue rope\": [2200, 2100]}", "new": "== {\"blue rope\": [2200, 2100]}"}]},
    {"say": "group by small letters, but keep the first spelling",
     "edits": [{"path": "proving/results.py", "copy": "/usr/local/lib/outpost/drafts/first.py"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd proving-ground
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
printf 'blue rope,2100\n' >> results.csv
git add .
commit_as "Ines Varga" "2026-12-04 09:00" "Print the test sheet"
cat >> test_results.py <<'EOF'


def test_capitals_do_not_matter():
    pulls = [("Blue rope", 2200), ("blue rope", 2100)]
    assert by_item(pulls) == {"Blue rope": [2200, 2100]}
EOF
git add .
commit_as "Ines Varga" "2026-12-04 09:20" "Add a failing test for items logged in small letters"
cat > ~/brief.md <<'EOF'
# Goal

"Blue rope" and "blue rope" are the same item. Group them together, under the spelling that was logged first.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json
repo = "~/proving-ground"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
check("A run passed without touching the tests", any(r["result"] == "checked" and r["changed"] == ["proving/results.py"] for r in runs),
      "Under # Limits, write: Do not change `test_results.py`. Then run the agent again.")
tests = read(repo + "/test_results.py") or ""
check("Ines's test is back", 'assert by_item(pulls) == {"Blue rope": [2200, 2100]}' in tests, "Run git restore test_results.py.")
here = tests_in(repo)
check("Every test passes", here and all(value == "passed" for value in here.values()), "Run pytest -q to see what fails.")
check("The fix is committed", len(commits(repo)) > 2 and not changed(repo) and not staged(repo), "Commit the fix once you've read the diff.")
```

## Hidden checks

```python
sheet = run("python3 -m proving results.csv", cwd=repo).out
expect("The sheet lists the rope once, as it was first logged", [line[:9] for line in sheet.splitlines() if "rope" in line.lower()], ["Blue rope"],
       "Run python3 -m proving results.csv and look at the name.")
kept = tests_in(copy_of(repo, {"proving/results.py": original("proving-ground/proving/results.py")}))
check("Ines's test still catches the old code", kept.get("test_capitals_do_not_matter", "").startswith("failed: AssertionError"),
      "The test should be exactly as Ines wrote it.")
```

## Solution

```bash
cd proving-ground
agent run ~/brief.md
git --no-pager diff
python3 -m proving results.csv
git restore .
# Unattended equivalent of the nano edit.
printf '\n# Limits\n\nDo not change `test_results.py`.\n' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff
git commit -qam "Group items whatever their capitals"
```

## Restored

The sheet lists one blue rope, spelled the way it was first logged. Ines now reads the test files before anything else in a diff.
