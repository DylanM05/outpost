---
id: prove-the-agents-test
kind: terminal
project: proving-ground
title: Prove the agent's test
system: Claim check
symbol: instrument
scene: repo
repo: ~/proving-ground
skills: agent-verification, testing
---

## Briefing

An item that breaks at exactly 2000 kg is good enough to climb on, but the test sheet called it hauling gear. The agent fixed that and added a test, and Ines committed both. The suite is green. Would it have been red before the fix?

## Objective

In `~/proving-ground`, the newest commit holds the fix and its test.

1. Read the commit with `git show`.
2. Bring back the old code only: `git restore --source HEAD~1 proving/ratings.py`. Keep the new test.
3. Run `pytest -q`. In the report box, type how many tests pass.
4. Edit the agent's test in `test_ratings.py` so that it fails on the old code because of the bug.
5. Bring the fix back with `git restore proving/ratings.py`. Check that every test passes, then commit the better test.

## Concept

A test that comes with a fix makes a claim: this would have caught the bug. The only way to know is to run it against the code that has the bug. If it passes there too, it isn't testing the fix.

Agents often write the test after the code, and see it pass the first time. A test that has never failed hasn't shown that it can.

The routine takes a minute. Put the old code back, keep the new test, and watch it fail for the right reason. An `AssertionError` about the wrong grade is the right reason. An `ImportError` isn't. Then put the fix back and watch it pass.

You can ask for this in a brief too: "Write the test first and show me that it fails."

## Hints

1. Every test passes on the old code, the agent's new one included. Which load does the new test use, and which load had the bug?
2. The bug only shows at exactly 2000 kg. 2001 was always fine.
3. Change `grade(2001)` to `grade(2000)` with `nano test_ratings.py`. Run `pytest -q` to see it fail, restore `proving/ratings.py`, run it again and commit.

## Report

With the old code back in place, and before you edit the test, how many tests pass?

```text
5
```

## Setup

```bash
player_git
cd proving-ground
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
cat > test_ratings.py <<'EOF'
from proving.ratings import grade


def test_strong_gear_can_climb():
    assert grade(2500) == "climb"


def test_hauling_starts_at_five_hundred():
    assert grade(500) == "haul"
    assert grade(499) == "scrap"
EOF
sed -i 's/kg >= CLIMB/kg > CLIMB/' proving/ratings.py
git add .
commit_as "Ines Varga" "2026-12-03 09:00" "Print the test sheet"
sed -i 's/kg > CLIMB/kg >= CLIMB/' proving/ratings.py
cat >> test_ratings.py <<'EOF'


def test_climbing_limit():
    assert grade(2001) == "climb"
EOF
git add .
commit_as "Ines Varga" "2026-12-03 10:30" "Let gear that breaks at 2000 kg climb, with a test"
```

## Checks

```python
repo = "~/proving-ground"
fixed = original("proving-ground/proving/ratings.py")
expect("You counted the tests that pass on the old code", (re.findall(r"\d+", answer()) or [""])[0], "5",
       "Restore the old ratings.py, run pytest -q and read its last line.", reveal=False)
check("The fix is back", read(repo + "/proving/ratings.py") == fixed, "Run git restore proving/ratings.py.")
here = tests_in(repo)
check("Every test passes with the fix", here and all(value == "passed" for value in here.values()), "Run pytest -q to see what fails.")
old = tests_in(copy_of(repo, {"proving/ratings.py": fixed.replace("kg >= CLIMB", "kg > CLIMB")}))
check("A test fails on the old code", any(value.startswith("failed: AssertionError") and here.get(name) == "passed" for name, value in old.items()),
      "The old code is only wrong at one load. Use that load in the test.")
```

## Hidden checks

```python
check("The other tests are still there", {"test_strong_gear_can_climb", "test_hauling_starts_at_five_hundred", "test_parse_line", "test_every_pull_is_kept"} <= set(here),
      "Change the agent's test and leave the others as they were.")
check("The better test is committed", len(commits(repo)) > 2 and not changed(repo) and not staged(repo), "Commit test_ratings.py.")
```

## Solution

```bash
cd proving-ground
git --no-pager show
git restore --source HEAD~1 proving/ratings.py
pytest -q
# Unattended equivalent of the nano edit.
sed -i 's/grade(2001)/grade(2000)/' test_ratings.py
pytest -q
git restore proving/ratings.py
pytest -q
git commit -qam "Test the climbing limit at exactly 2000 kg"
```

## Restored

The test has now failed on the old code and passed on the new. Ines adds a question to the handover sheet: "Seen it fail?"
