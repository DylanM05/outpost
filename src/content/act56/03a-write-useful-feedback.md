---
id: write-useful-feedback
kind: terminal
project: proving-ground
title: Write useful feedback
system: Feedback line
symbol: controller
scene: repo
repo: ~/proving-ground
skills: agent-review, agent-briefs
---

## Briefing

Two new ropes have a comma in their name, and the test sheet crashes on them. The agent's fix passes every test. The sheet no longer crashes, but it now scraps a rope that's fit to climb on. Someone has already written feedback: "That's wrong. Try again."

## Objective

1. In `~/proving-ground`, run `agent run ~/brief.md`. Then run `python3 -m proving results.csv` and compare the sheet with `results.csv`.
2. Send the feedback that's there: `agent run ~/brief.md --feedback ~/feedback.md`. See what changes.
3. Rewrite `~/feedback.md`. Start it with these four lines, in this order, and fill in each one:

   ```text
   File: the file to fix
   Input: a line from results.csv that goes wrong, copied exactly
   Expected: the pair parse_line should return for it
   Check: the command that runs the tests
   ```

   Write the pair the way Python does, with nothing after it. For the line `Blue rope,2200` it would be `("Blue rope", 2200)`.

   Below them, say what happens now and ask for a test with that line. The checks compare the four lines with the log. The rest is for you to judge: could a stranger work from it?
4. Send it again, read the diff and commit the result.

## Concept

"That's wrong" tells the agent to change something, but not what. Feedback works when it would let a stranger reproduce the problem. For another function it could read:

```text
File: proving/ratings.py
Input: grade(2000)
Expected: "climb"
Check: pytest -q

It returns "haul" now, but the limit is 2000 or more. Add a test for exactly 2000.
```

The labels aren't magic words for real agents. They stop you from leaving out a part.

Say what you saw before you say why you think it happened. Your guess about the cause may be wrong, and an agent can follow a wrong guess a long way. The input and the expected result are facts.

Asking for a test keeps the lesson. The first fix passed because no test had a comma in a name.

The practice agent needs all four lines before it changes its answer. A real one may guess right from less, and vague feedback can also make it change code that was fine.

## Hints

1. How many ropes with a comma are in `results.csv`, and how many are on the sheet? What happened to their names?
2. The code is in `proving/results.py`. One line that goes wrong is `Rope, 10 mm,2100`. What pair should `parse_line` return for it?
3. The input is `Rope, 10 mm,2100`, so write `Expected: ("Rope, 10 mm", 2100)`. The other two lines are `File: proving/results.py` and `Check: pytest -q`. Then add: The name comes out as "Rope" now. Add a test for that line.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost/drafts
cd /usr/local/lib/outpost/drafts
cat > ends.py <<'PY'
"""Pulls from the test log: the item, and the load in kg that broke it."""


def parse_line(line):
    """Turn "Blue rope,2200" into ("Blue rope", 2200)."""
    parts = line.split(",")
    return parts[0].strip(), int(parts[-1])


def by_item(results):
    """The loads of each item, in the order they were pulled."""
    found = {}
    for name, kg in results:
        found.setdefault(name, []).append(kg)
    return found
PY
cat > last_comma.py <<'PY'
"""Pulls from the test log: the item, and the load in kg that broke it."""


def parse_line(line):
    """Turn "Blue rope,2200" into ("Blue rope", 2200).

    The load comes after the last comma, so a name can have commas too.
    """
    name, kg = line.rsplit(",", 1)
    return name.strip(), int(kg)


def by_item(results):
    """The loads of each item, in the order they were pulled."""
    found = {}
    for name, kg in results:
        found.setdefault(name, []).append(kg)
    return found
PY
cat > test_10_mm.py <<'PY'
from proving.results import by_item, parse_line


def test_parse_line():
    assert parse_line("Blue rope,2200\n") == ("Blue rope", 2200)


def test_a_name_can_have_a_comma():
    assert parse_line("Rope, 10 mm,2100\n") == ("Rope, 10 mm", 2100)


def test_every_pull_is_kept():
    pulls = [("Blue rope", 2200), ("Old sling", 480), ("Blue rope", 2150)]
    assert list(by_item(pulls).values()) == [[2200, 2150], [480]]
PY
sed 's/Rope, 10 mm/Rope, 8 mm/g; s/2100/450/g' test_10_mm.py > test_8_mm.py
python3 - <<'PY'
import json
drafts = "/usr/local/lib/outpost/drafts/"


def label(name):
    return rf"^(?:[ \t]*\d+[.)])?[^\w\n]*{name}[^\w\n]*:"


def pair(name, kg):
    """The pair for the line it follows, with one kind of quote around the name."""
    return (label("input") + rf"\W*(?-i:{name},{kg})\W*$[\s\S]*" + label("expected")
            + rf"[ \t`*]*\( *(?:\x22(?-i:{name})\x22|\x27(?-i:{name})\x27) *, *{kg} *\)[ \t`*.]*$")


ropes = {"test_10_mm.py": pair("Rope, 10 mm", 2100), "test_8_mm.py": pair("Rope, 8 mm", 450)}
facts = {
    "file": label("file") + r".*(?<![\w-])results\.py(?!\.?\w)",
    "input": label("input") + r"\W*(?-i:Rope, 10 mm,2100|Rope, 8 mm,450)\W*$",
    "pair": "|".join(ropes.values()),
    # pytest has to be the command, and not a word in another one.
    "check": label("check") + r"(?!.*\b(?:don.?t|not|never|without)\b.*pytest)[ \t`*\x22\x27]*"
             r"(?:.*(?:\b(?:run|runs|running|then|with|use|using|the|and|via)\s+|&&|[;:(,`])[ \t`*\x22\x27]*)?"
             r"(?:python[\d.]* +-m +)?pytest(?!-?\w|\.\w)",
}
# The mission's checks read the same patterns.
with open("/usr/local/lib/outpost/feedback.json", "w") as file:
    json.dump(facts, file)


def useful(rope):
    return r"(?m)\A" + "".join(rf"(?=[\s\S]*(?:{part}))" for part in (facts["file"], rope, facts["check"]))


tasks = [{
    "goal": r"comma|name|rope|split|crash|line",
    "variants": [{"when": {"feedback": useful(rope)}, "attempts": [
        {"say": "split at the last comma only, and test the line from the feedback",
         "edits": [{"path": "proving/results.py", "copy": drafts + "last_comma.py"},
                   {"path": "test_results.py", "copy": drafts + test}]}]} for test, rope in ropes.items()],
    "attempts": [
        {"say": "split at every comma, then use the first part and the last",
         "edits": [{"path": "proving/results.py", "copy": drafts + "ends.py"}]}],
}]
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
printf 'Rope, 10 mm,2100\nRope, 8 mm,450\n' >> results.csv
git add .
commit_as "Ines Varga" "2026-12-05 09:00" "Print the test sheet"
cat > ~/brief.md <<'EOF'
# Goal

The test sheet crashes when an item has a comma in its name. Print those items like any other.

# Done when

Every test passes when you run `pytest -q`.
EOF
cat > ~/feedback.md <<'EOF'
That's wrong. Try again.
EOF
```

## Checks

```python
import json
repo = "~/proving-ground"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
sent = [r["feedback"] for r in runs if r["feedback"].strip()]
last = sent[-1] if sent else ""
facts = json.loads(read("/usr/local/lib/outpost/feedback.json"))
def says(fact):
    return re.search(facts[fact], last, re.I | re.M)
check("Your feedback names the file", says("file"), "Start a line with File: and name the file that holds parse_line. Then send the feedback again.")
check("It gives a line that goes wrong", says("input"), "After Input: copy a whole line with a comma in the name from results.csv, exactly as it is there, and nothing else.")
check("It says what that line should give", says("pair"), "Below the input, start a line with Expected: and give the pair for that same line, written like (\"Blue rope\", 2200).")
check("It says how to check", says("check"), "Start a line with Check: and give the pytest command that runs the tests.")
sheet = run("python3 -m proving results.csv", cwd=repo).out
check("Both ropes are on the sheet", "Rope, 10 mm" in sheet and "Rope, 8 mm" in sheet, "Run python3 -m proving results.csv. Each rope needs its own line.")
```

## Hidden checks

```python
out = run("python3 -c \"from proving.results import parse_line as p; print(p('Sling, wide, red,900'), p('Hook,75'))\"", cwd=repo).out.strip()
expect("Any number of commas works", out, "('Sling, wide, red', 900) ('Hook', 75)")
here = tests_in(repo)
check("Every test passes", here and all(value == "passed" for value in here.values()), "Run pytest -q to see what fails.")
first_try = original("proving-ground/proving/results.py").replace('name, kg = line.split(",")', 'name, kg = line.split(",")[0], line.split(",")[-1]')
old = tests_in(copy_of(repo, {"proving/results.py": first_try}))
check("A test would catch the first fix", any(value.startswith("failed: AssertionError") for value in old.values()),
      "The suite needs a test with a comma in a name.")
check("The result is committed", len(commits(repo)) > 1 and not changed(repo) and not staged(repo), "Commit the fix and its test.")
```

## Solution

```bash
cd proving-ground
agent run ~/brief.md
python3 -m proving results.csv
agent run ~/brief.md --feedback ~/feedback.md
# Unattended equivalent of the nano edit.
cat > ~/feedback.md <<'EOF'
File: proving/results.py
Input: Rope, 10 mm,2100
Expected: ("Rope, 10 mm", 2100)
Check: pytest -q

The name comes out as "Rope" now. Add a test for that line.
EOF
agent run ~/brief.md --feedback ~/feedback.md
git --no-pager diff
git commit -qam "Allow commas in item names"
```

## Restored

The 10 mm rope is back on the climbing rack and the 8 mm one is in the bin. The old feedback goes on the noticeboard as an example of what not to send.
