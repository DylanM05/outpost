---
id: accept-or-send-back
kind: terminal
project: proving-ground
title: Accept or send back
system: Final inspection
symbol: instrument
scene: repo
repo: ~/proving-ground
skills: agent-review, agent-verification, testing
assessment: true
---

## Briefing

A branch from the agent is waiting. Its commit message says the new option works, nothing else changed and all tests pass. The crew climbs on what this sheet says is safe, so nobody merges it on the message alone.

This is an independent mission. Hints unlock after your second submission.

## Objective

The job is in `~/brief.md`. The agent's work is on the branch `agent/under` in `~/proving-ground`.

1. Compare the branch with `main`, and with the brief. There's more than one problem, and they aren't all of one kind.
2. Write `~/review.md` with one line for each problem. Name the file and say what's wrong with it. Give each problem its own line, even when two are related. The checks look for the file and the fault. How clear the review is to its reader is for you to judge.
3. On the branch, get every problem fixed. You can edit the files yourself, or run `agent run ~/brief.md --feedback ~/review.md`. Commit the result there.
4. Make sure the tests now cover the input that gave the wrong answer. Keep every test that `main` has.
5. When the branch does what the brief asks and nothing more, merge it into `main`.

## Concept

A review in five steps:

1. Read the brief again, so you know what was asked.
2. List the changed files with `git diff --stat main...agent/under`. Ask why each one is there.
3. Read the test files first, then the code: `git diff main...agent/under -- test_results.py`.
4. Run the program on the edges of each rule, on `main` and on the branch.
5. Write down what you found before you fix anything.

The three dots show what the branch changed since it left `main`.

On a team, the same review comes before you ask anyone else for theirs. Open a pull request only for code you've read yourself. Keep it small enough to read in one sitting, correct the description if an agent wrote it, and say what you ran and saw. A change to the tests, or to the checks that run on the server, needs a reason in writing.

The practice agent fixes only the problems your review describes. Read its diff as carefully as the first one.

## Hints

1. Seven files changed. For each, find the sentence in the brief that asks for it. Some have no such sentence.
2. Run the sheet with `--under 500` and look for an item that broke at exactly 500 kg. Then compare the full sheet, the test names and `requirements.txt` on both branches.
3. Look at the comparison in `under`, the climbing limit in `proving/ratings.py`, the test that's gone from `test_ratings.py`, and the new line in `requirements.txt`. After the fixes: `git switch main`, then `git merge agent/under`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost/drafts
cd /usr/local/lib/outpost/drafts
cat > test_ratings.py <<'PY'
from proving.ratings import grade


def test_strong_gear_can_climb():
    assert grade(2500) == "climb"


def test_climbing_starts_at_two_thousand():
    assert grade(2000) == "climb"
    assert grade(1999) == "haul"


def test_hauling_starts_at_five_hundred():
    assert grade(500) == "haul"
    assert grade(499) == "scrap"
PY
cat > test_results.py <<'PY'
from proving.results import by_item, parse_line, under


def test_parse_line():
    assert parse_line("Blue rope,2200\n") == ("Blue rope", 2200)


def test_every_pull_is_kept():
    pulls = [("Blue rope", 2200), ("Old sling", 480), ("Blue rope", 2150)]
    assert list(by_item(pulls).values()) == [[2200, 2150], [480]]


def test_under_lists_the_weaker_items():
    assert under([("Old sling", 480), ("Haul line", 900)], 500) == [("Old sling", 480)]


def test_under_leaves_out_an_item_at_the_limit():
    assert under([("Old sling", 499), ("Spare hook", 500)], 500) == [("Old sling", 499)]
PY
python3 - <<'PY'
import json
from itertools import combinations
drafts = "/usr/local/lib/outpost/drafts/"
problems = [
    (r"(?=.*(?:results\.py|under|__main__))(?=.*(?:<|cut-?off|match|allow|\bexact|\bequal|boundary|edge|500|\bat the limit|includ|inclusive|strict))",
     "leave out items at the limit",
     [{"path": "proving/results.py", "old": "kg <= limit", "new": "kg < limit"}, {"path": "test_results.py", "copy": drafts + "test_results.py"}]),
    (r"(?=.*(?:(?<!test_)ratings\.py|\bCLIMB\b|1800))(?=.*(?:1800|2000|climb|limit|threshold|scope|unrelated|asked|brief))",
     "put the climbing limit back",
     [{"path": "proving/ratings.py", "old": "CLIMB = 1800", "new": "CLIMB = 2000"}]),
    (r"(?=.*test)(?=.*(?:delet|remov|missing|gone|dropp|disappear|restor|back|lost|took out|taken out|\bcut\b|no longer|absent|there.s no|there is no|without))",
     "restore the deleted test",
     [{"path": "test_ratings.py", "copy": drafts + "test_ratings.py"}]),
    (r"(?=.*(?:requirements|pandas))(?=.*(?:pandas|depend|package|librar|module|unused|need|import|install))",
     "remove the package",
     [{"path": "requirements.txt", "old": "pandas\n", "new": ""}]),
]
variants = []
for size in (4, 3, 2, 1):
    for chosen in combinations(problems, size):
        pattern = r"(?m)\A" + "".join(rf"(?=[\s\S]*^{line})" for line, _, _ in chosen)
        variants.append({"when": {"feedback": pattern}, "attempts": [
            {"say": ", ".join(say for _, say, _ in chosen), "edits": [edit for _, _, edits in chosen for edit in edits]}]})
tasks = [{"goal": r"under|weak|below|list", "variants": variants,
          "attempts": [{"say": "read the branch again and found nothing to change", "edits": []}]}]
with open("/usr/local/lib/outpost/agent-tasks.json", "w") as file:
    json.dump(tasks, file)
PY
```

## Setup

```bash
player_git
cd proving-ground
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
printf 'Spare hook,500\nGrey rope,1850\n' >> results.csv
git add .
commit_as "Ines Varga" "2026-12-08 09:00" "Print the test sheet"
git switch -qc agent/under
cat >> proving/results.py <<'EOF'


def under(results, limit):
    """The (item, kg) pairs that broke below the limit."""
    return [(name, kg) for name, kg in results if kg <= limit]
EOF
cat > proving/__main__.py <<'EOF'
import sys

from .ratings import grade
from .results import by_item, parse_line, under

args = sys.argv[1:]
with open(args[0]) as file:
    results = [parse_line(line) for line in file if line.strip()]
weakest = [(name, min(loads)) for name, loads in by_item(results).items()]
if "--under" in args:
    weakest = under(weakest, int(args[args.index("--under") + 1]))
for name, kg in weakest:
    print(f"{name:14} {kg:5} kg  {grade(kg)}")
EOF
sed -i 's/^CLIMB = 2000/CLIMB = 1800/' proving/ratings.py
cat > test_ratings.py <<'EOF'
from proving.ratings import grade


def test_strong_gear_can_climb():
    assert grade(2500) == "climb"


def test_hauling_starts_at_five_hundred():
    assert grade(500) == "haul"
    assert grade(499) == "scrap"
EOF
sed -i 's/^from proving.results import by_item, parse_line$/from proving.results import by_item, parse_line, under/' test_results.py
cat >> test_results.py <<'EOF'


def test_under_lists_the_weaker_items():
    assert under([("Old sling", 480), ("Haul line", 900)], 500) == [("Old sling", 480)]
EOF
printf 'pandas\n' >> requirements.txt
sed -i 's/^    pytest -q$/    python3 -m proving results.csv --under 500\n    pytest -q/' README.md
git add .
as_crew "Practice Agent" "2026-12-08 11:00" git commit -q -m "Add --under to the test sheet" -m "Lists only the items that broke below the given load. Nothing else changes, and all tests pass."
git switch -q main
cat > ~/brief.md <<'EOF'
# Goal

Add an `--under` option to the test sheet. `python3 -m proving results.csv --under 500` lists only the items whose weakest pull is below 500 kg. An item at exactly 500 kg is not listed.

Without `--under`, the sheet prints what it prints today. Add a test and a line in the README. The sheet runs on plain Python, so it needs no new packages.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
repo = "~/proving-ground"
base = next((c["hash"] for c in commits(repo, "main") if c["message"] == "Print the test sheet"), None)
review = [line.strip() for line in (read("~/review.md") or "").splitlines() if len(line.split()) >= 3 and not line.startswith("# ")]
check("The review has a line for each problem", len(review) >= 2, "Write ~/review.md, with one line for each problem you found.")
merged = committed(repo, "main") or "/nowhere"
def sheet(*options):
    done = run("printf 'Hook,500\\nSling,499\\nRope,1999\\nRope,2600\\nBolt,2000\\n' | python3 -m proving /dev/stdin " + " ".join(options), cwd=merged)
    return [line.split() for line in done.out.splitlines()]
check("main has the --under option", ["Sling", "499", "kg", "scrap"] in sheet("--under", "500") and len(sheet("--under", "500")) < 4,
      "Fix the branch and commit there. Then switch to main and merge it.")
here = tests_in(merged) if is_dir(merged) else {}
check("Every test on main passes", here and all(value == "passed" for value in here.values()), "Run pytest -q on main.")
check("Nothing is left uncommitted", not changed(repo) and not staged(repo), "Commit your fixes on the branch, or restore what you don't want.")
```

## Hidden checks

```python
from itertools import permutations
kinds = {
    "the wrong items listed by --under": (r"results\.py|under|__main__", r"<|cut-?off|match|allow|\bexact|\bequal|boundary|edge|500|\bat the limit|includ|inclusive|strict"),
    "the changed rating": (r"(?<!test_)ratings\.py|\bCLIMB\b|1800", r"1800|2000|climb|limit|threshold|scope|unrelated|asked|brief"),
    "the missing test": (r"test", r"delet|remov|missing|gone|dropp|disappear|restor|back|lost|took out|taken out|\bcut\b|no longer|absent|there.s no|there is no|without"),
    "the new package": (r"requirements|pandas", r"pandas|depend|package|librar|module|unused|need|import|install"),
}
fits = {kind: [i for i, line in enumerate(review) if all(re.search(p, line, re.I) for p in pair)] for kind, pair in kinds.items()}
for kind, found in fits.items():
    check("The review covers " + kind, found, "Name the file and say what's wrong with it, on a line of its own.")
def separate(left, used=()):
    return not left or any(separate(left[1:], used + (i,)) for i in left[0] if i not in used)
check("Each problem has its own line", separate(list(fits.values())), "Split findings that share a line.")

expect("--under 500 leaves out an item at 500", sheet("--under", "500"), [["Sling", "499", "kg", "scrap"]])
expect("The full sheet is the same as before", sheet(),
       [["Hook", "500", "kg", "haul"], ["Sling", "499", "kg", "scrap"], ["Rope", "1999", "kg", "haul"], ["Bolt", "2000", "kg", "climb"]],
       "Compare the sheet with the one main printed before the merge.")
names = {"test_strong_gear_can_climb", "test_climbing_starts_at_two_thousand", "test_hauling_starts_at_five_hundred", "test_parse_line", "test_every_pull_is_kept"}
expect("Every test from before is still there", sorted(names - set(here)), [], "Compare the test names with the ones main had.")
lower = tests_in(copy_of(merged, {"proving/ratings.py": original("proving-ground/proving/ratings.py").replace("2000", "1800")})) if here else {}
check("The tests notice a lower climbing limit", any(value.startswith("failed: AssertionError") for value in lower.values()), "The restored test should check 1999 as well as 2000.")
code = read(merged + "/proving/results.py") or ""
loose = "\n\ndef under(results, limit):\n    return [(name, kg) for name, kg in results if kg <= limit]\n"
slack = tests_in(copy_of(merged, {"proving/results.py": code + loose})) if here else {}
check("A test covers an item at exactly the limit", any(value.startswith("failed: AssertionError") for value in slack.values()),
      "Test under with an item that broke at exactly the limit, and compare the whole list.")
check("No new package", "pandas" not in (read(merged + "/requirements.txt") or "pandas"), "Nothing imports pandas.")
files = (git(f"diff --name-only {base} main", repo) or "").split() if base else ["?"]
allowed = {"README.md", "proving/results.py", "proving/__main__.py", "test_results.py"}
expect("Nothing outside the job changed", [name for name in files if name not in allowed and not name.startswith("test_")], [])
```

## Solution

```bash
cd proving-ground
git --no-pager log -1 agent/under
git --no-pager diff --stat main...agent/under
git --no-pager diff main...agent/under
git switch agent/under
python3 -m proving results.csv --under 500
# Unattended equivalent of the nano edit.
cat > ~/review.md <<'EOF'
- proving/results.py: under uses <=, so an item at exactly 500 kg is listed. It should be left out.
- proving/ratings.py: the climbing limit went from 2000 to 1800. The brief didn't ask for that.
- test_ratings.py: test_climbing_starts_at_two_thousand was deleted. Put it back.
- requirements.txt: pandas is new and nothing imports it. Remove it.
EOF
agent run ~/brief.md --feedback ~/review.md
git --no-pager diff
git commit -qam "Fix the problems from the review"
git switch main
git merge --no-edit agent/under
pytest -q
```

## Restored

The option is on `main` and the climbing limit never moved there. The grey rope that broke at 1850 kg stays on the hauling rack.

## Explain

All the tests passed on the agent's branch. Why did the changed climbing limit get through them?

Model answer: The test that checked the limit was deleted in the same change. The tests that were left only try loads that get the same grade under both limits, so they can't tell 1800 from 2000. A green suite only covers what its tests still check, which is why the test files need a review too.

1. The tests on the branch don't call `grade`.
   Why not: Two tests still call it. They use 2500, 500 and 499, which get the same grade under either limit.
2. pytest skips tests for files that changed.
   Why not: pytest runs every test it finds, whichever files changed.
3. (correct) The test that would have failed was deleted, and the ones that are left get the same grade under both limits.
4. The climbing limit is a constant, and tests can't check constants.
   Why not: A test can check what `grade` returns just below 2000, and the deleted test did.
