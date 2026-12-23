---
id: take-home-exercise
kind: terminal
title: The take-home exercise
system: Take-home desk
symbol: controller
scene: repo
repo: ~/takehome
skills: interviewing, testing, commits, python-cli
assessment: true
---

## Briefing

The ferry office sends a small exercise: a page of requirements, a sample file and an empty space for your code. They'll read the code, run the tests and look at the history. They'll also read your notes, because the page leaves one thing unsaid.

This is the independent mission for The hiring desk. Hints unlock after your second submission.

## Objective

Work in the Git repository `~/takehome`. Read `TASK.md` first, and leave it and `waits.txt` as they are.

1. **Code.** Write `queue_report.py` to meet `TASK.md`.
2. **Tests.** Write plain `test_` functions with no parameters in `test_queue_report.py`. Call `report` directly and give it a list. Submit runs your tests against three broken versions. One ignores the last line it's given, one stops with an error at a line that isn't good, and one makes a different choice from yours in the open case below. Your tests must catch all three.
3. **Notes.** `TASK.md` leaves one case open that real data will reach. Find it and choose a sensible behaviour that gives the same answer every time. In `NOTES.md`, under a heading `## Open question`, explain your choice in at least 15 words. Add a code block with a line that starts with `$ `, then a `python3 queue_report.py` command on a small example file that reaches the open case, then exactly what it prints. Commit the example file too.
4. **History.** Commit your work in at least two commits on top of the one that's there. Give each a different message of at least 10 characters that says what it does. Leave nothing uncommitted, and keep `__pycache__` out of the commits.

Submit grades a fresh copy of your last commit.

## Concept

Exercises like this vary, and so do the people who read them. These habits are useful whoever is reading:

- Read the whole page before you start, and list what it doesn't say. If you can ask, ask. If you can't, choose, and write the choice down.
- Do what was asked, and stop there. Put further ideas in the notes.
- Commit in steps that make sense alone, such as the report first and the tests next.
- Before you send it, clone it into a new folder and follow your own instructions.

If you were given a time limit, keep to it and say what you'd do next.

`git log --oneline` shows the history a reader will see. `pytest` runs your tests.

## Hints

1. Work through `waits.txt` by hand. Then change one number so that two desks are harder to put in order. Does `TASK.md` say what to do?
2. Keep a dictionary from each desk to its number of visits and its longest wait. Use `split(",")` and check that there are exactly two parts, that the name isn't empty and that the minutes are digits. When two desks have the same longest wait, alphabetical order is one sensible choice.
3. Test one good file, one list with a bad line and one tie. In a tie test, compare the whole list, as in `assert report(["b,5", "a,5"]) == ["a visits=1 longest=5", "b visits=1 longest=5", "skipped=0"]`. List `__pycache__/` and `.pytest_cache/` in `.gitignore`.

## Setup

```bash
player_git
mkdir takehome
cd takehome
git init -q
cat > TASK.md <<'EOF'
# Queue report

Write `queue_report.py` with a function `report(lines)`.

- `lines` is a list of text lines. A good line has a desk name, one comma and
  a whole number of minutes, such as `north,12`. The minutes are written with
  the digits 0 to 9 only, so `0` is good and `-3` isn't.
- Ignore spaces and line endings around the name and around the minutes.
  Upper and lower case are different names. A name can't be empty.
- Ignore blank lines. Skip any other line that isn't good, and count it.
- Return a list of text lines, with one line for each desk:
  `north visits=2 longest=12`. The desk with the longest single wait
  comes first.
- The last line is always `skipped=1`, with the number of lines you skipped,
  even when that's 0.

`python3 queue_report.py waits.txt` prints those lines. You can assume the
file exists and holds plain text.

For `waits.txt`, the result is:

    south visits=2 longest=31
    north visits=3 longest=12
    pier visits=1 longest=4
    skipped=2
EOF
cat > waits.txt <<'EOF'
north,12
south,8
north,3
pier,4

south, 31
pier,soon
north,12
east
EOF
git add TASK.md waits.txt
commit_as "Ines Varga" "2026-12-14 09:00" "Add the exercise"
```

## Checks

```python
REPO = "~/takehome"
FIRST = "619ca4324cd9c9e60ae0099a240ee2cd40899756"
snap = committed(REPO) or "/nonexistent"
history = commits(REPO)
hashes = [c["hash"] for c in history]
own = [c for c in history if c["hash"] != FIRST]

done = run("python3 queue_report.py waits.txt", snap, timeout=15)
expect("The sample file gives the result in TASK.md", done.out.split("\n") if done.code == 0 else done.err.strip()[-300:] or "an error",
       ["south visits=2 longest=31", "north visits=3 longest=12", "pier visits=1 longest=4", "skipped=2", ""],
       "Commit queue_report.py, then run python3 queue_report.py waits.txt and compare.")

is_there = is_file(snap + "/test_queue_report.py")
results = tests_in(copy_of(snap)) if is_there else {}
passing = check("Your tests pass", results and all(v == "passed" for v in results.values()),
                "Commit test_queue_report.py and run pytest. " + "; ".join(f"{k} {v}" for k, v in results.items() if v != "passed")[:300])


def parse(text):
    # What TASK.md settles: each desk's visits and longest wait, and the skipped lines.
    desks, skipped = {}, 0
    for line in text.splitlines():
        if not line.strip():
            continue
        parts = [p.strip() for p in line.split(",")]
        if len(parts) != 2 or not parts[0] or not re.fullmatch(r"[0-9]+", parts[1]):
            skipped += 1
            continue
        visits, longest = desks.get(parts[0], (0, 0))
        desks[parts[0]] = (visits + 1, max(longest, int(parts[1])))
    return desks, skipped


def waits_in_order(text, printed):
    # Whether printed is a right answer for text, whatever the order of equal waits.
    desks, skipped = parse(text)
    wanted = sorted(f"{name} visits={v} longest={w}" for name, (v, w) in desks.items())
    longest = [int(line.rsplit("=", 1)[1]) for line in printed[:-1] if re.search(r"longest=[0-9]+$", line)]
    return printed[-1:] == [f"skipped={skipped}"] and sorted(printed[:-1]) == wanted and longest == sorted(longest, reverse=True)


notes = read(snap + "/NOTES.md") or ""
FENCE = re.compile(r"(?ms)^ {0,3}(`{3,}|~{3,})[^\n]*\n(.*?)^ {0,3}\1[ \t]*$")
section = re.search(r"(?mis)^## +Open question[ #]*$(.*?)(?=^## |\Z)", notes)
section = section[1] if section else ""
check("NOTES.md explains your choice", len(FENCE.sub("", section).split()) >= 15,
      "Under ## Open question in NOTES.md, write at least 15 words about the open case, your choice and why.")
example, printed = "", []
for fence in FENCE.finditer(section):
    for chunk in re.split(r"(?m)^\$ ", fence[2])[1:]:
        command, _, shown = chunk.partition("\n")
        if not example and "queue_report.py" in command:
            example, printed = command.strip(), [line.rstrip() for line in shown.strip().splitlines()]
found = [name for name in tracked(REPO) if example and name not in ("queue_report.py", "waits.txt")
         and name in [os.path.normpath(word) for word in example.split()]]
if check("NOTES.md has an example", example and found,
         "Add a code block with a line that starts with $ and a space, then python3 queue_report.py and your example file. Commit that file."):
    data = read(snap + "/" + found[0]) or ""
    waits = [longest for _, longest in parse(data)[0].values()]
    check("The example reaches the open case", len(waits) != len(set(waits)),
          "TASK.md settles everything about this file. Which two results could it list in either order?")
    outs = [run(f"export PYTHONHASHSEED={seed}; {example}", copy_of(snap), timeout=15) for seed in (1, 2)]
    check("The example prints what NOTES.md says", outs[0].code == 0 and printed == [line.rstrip() for line in outs[0].out.strip().splitlines()],
          "Run the command from NOTES.md and paste exactly what it prints.")
    check("The open case gives the same answer every time", outs[0].out == outs[1].out,
          "Two runs gave different orders. A set has no fixed order, so sort by something.")

left = status(REPO)
check("Two or more commits of your own", FIRST in hashes and len(own) >= 2, "Build on the commit that's there. git log --oneline shows the history.")
messages = [c["message"].strip().casefold() for c in own]
check("Each commit has its own message", messages and len(set(messages)) == len(messages) and all(len(m) >= 10 for m in messages),
      "Use a different message for each commit, at least 10 characters long.")
check("Nothing left uncommitted", is_repo(REPO) and not left, "Run git status. Commit what belongs, and list __pycache__/ and .pytest_cache/ in .gitignore.")
check("No generated files in the commits", own and not any("__pycache__" in name or ".pytest_cache" in name for name in tracked(REPO)),
      "Remove them with git rm -r --cached __pycache__, add them to .gitignore and commit.")
check("The exercise is unchanged", FIRST in hashes and all(show(REPO, "HEAD", name) == show(REPO, FIRST, name) for name in ("TASK.md", "waits.txt")),
      "Restore them with git restore --source=" + FIRST[:7] + " TASK.md waits.txt, then commit.")
```

## Hidden checks

```python
CASES = {
    "One bad line of each kind": "a,1\n,5\nb,-3\nc,1.5\nd,+4\ne,1,2\nf\ng,\nh,4 5\n",
    "Spaces, blank lines and capitals": "  Pier , 7 \n\n   \npier,9\nPier,2\n",
    "A wait of 0": "hut,0\n",
    "Names with spaces": "north gate,5\nsouth gate,6\n",
    "Numbers compared as numbers": "a,9\nb,10\nc,100\n",
    "An empty file": "",
}
# Starting Python is slow in this machine, so one process runs every case,
# each as a fresh python3 queue_report.py input.txt.
DRIVER = '''import io, json, runpy, sys
real, found = sys.stdout, []
for text in json.load(open("_outpost_cases.json")):
    with open("input.txt", "w") as file:
        file.write(text)
    sys.argv = ["queue_report.py", "input.txt"]
    sys.stdout = io.TextIOWrapper(io.BytesIO(), encoding="utf-8")
    good = True
    try:
        runpy.run_path("queue_report.py", run_name="__main__")
    except SystemExit as exc:
        good = exc.code in (None, 0)
    except Exception:
        good = False
    sys.stdout.flush()
    found.append([good, sys.stdout.buffer.getvalue().decode()])
json.dump(found, real)
'''
if is_dir(snap):
    ready = copy_of(snap, {"_outpost_cases.json": json.dumps(list(CASES.values())), "_outpost_driver.py": DRIVER})
    done = run("python3 _outpost_driver.py", ready, timeout=15)
    outputs = json.loads(done.out) if done.code == 0 else [[False, ""]] * len(CASES)
    for (label, text), (good, printed_out) in zip(CASES.items(), outputs):
        check(label, good and waits_in_order(text, printed_out.splitlines()),
              (f"It printed {printed_out[:200]!r}. " if good else "It stopped with an error. ") + "Compare it with TASK.md.")

source = read(snap + "/queue_report.py")
if passing and source is not None:
    WRAP = '''import _learner_queue_report as _own
globals().update({k: v for k, v in vars(_own).items() if not k.startswith("__")})


def _wait(line):
    return line.rsplit("=", 1)[1]


def _good(line):
    parts = [p.strip() for p in line.split(",")]
    return len(parts) == 2 and parts[0] and parts[1].isascii() and parts[1].isdigit()


def report(lines):
    lines = list(lines)
'''

    def outcome(body):
        # Your tests, run with report() wrapped in body.
        found = tests_in(copy_of(snap, {"_learner_queue_report.py": source, "queue_report.py": WRAP + body}))
        return [value for value in found.values() if value != "passed"]

    if check("Your tests call report with a list", not outcome("    return _own.report(lines)\n"),
             "Your tests should import report from queue_report and call it with a list of lines."):
        check("Broken version 1 caught: ignores the last line", outcome("    return _own.report(lines[:-1])\n"),
              "Put a line that changes the result at the end of a test's list.")
        check("Broken version 2 caught: stops at a bad line", outcome(
            "    if any(line.strip() and not _good(line) for line in lines):\n        raise ValueError('bad line')\n    return _own.report(lines)\n"),
            "Test a list that contains a line to skip.")
        check("Broken version 3 caught: chooses differently in the open case", outcome(
            "    import itertools\n    result = _own.report(lines)\n    out = []\n"
            "    for _, group in itertools.groupby(result[:-1], _wait):\n        out.extend(reversed(list(group)))\n    return out + result[-1:]\n"),
            "Write a test for the case in your notes, and compare the whole list.")
```

## Solution

```bash
cd takehome
cat TASK.md waits.txt
printf '%s\n' __pycache__/ .pytest_cache/ > .gitignore
# Unattended equivalents of writing the files in nano. sed turns @@ into ##.
cat > queue_report.py <<'EOF'
"""Summarise how long visitors waited at each desk."""
import sys


def parse_line(line):
    """Return (desk, minutes), or None when the line isn't good."""
    parts = [part.strip() for part in line.split(",")]
    if len(parts) != 2:
        return None
    name, minutes = parts
    if not name or not (minutes.isascii() and minutes.isdigit()):
        return None
    return name, int(minutes)


def report(lines):
    visits = {}
    longest = {}
    skipped = 0
    for line in lines:
        if not line.strip():
            continue
        visit = parse_line(line)
        if visit is None:
            skipped += 1
            continue
        name, minutes = visit
        visits[name] = visits.get(name, 0) + 1
        longest[name] = max(longest.get(name, 0), minutes)
    order = sorted(visits, key=lambda name: (-longest[name], name))
    result = [f"{name} visits={visits[name]} longest={longest[name]}" for name in order]
    return result + [f"skipped={skipped}"]


if __name__ == "__main__":
    with open(sys.argv[1]) as file:
        print("\n".join(report(list(file))))
EOF
python3 queue_report.py waits.txt
git add .gitignore queue_report.py
git commit -qm "Report visits and longest wait for each desk"
cat > test_queue_report.py <<'EOF'
from queue_report import report


def test_longest_wait_comes_first():
    assert report(["north,12", "south,8", "south,31"]) == [
        "south visits=2 longest=31", "north visits=1 longest=12", "skipped=0"]


def test_bad_lines_are_counted():
    assert report(["north,-3", "", "north,2"]) == ["north visits=1 longest=2", "skipped=1"]


def test_equal_waits_are_alphabetical():
    assert report(["b,5", "a,5"]) == ["a visits=1 longest=5", "b visits=1 longest=5", "skipped=0"]
EOF
pytest
printf '%s\n' south,9 north,9 > tie.txt
cat > NOTES.md <<'EOF'
# Notes

@@ Open question

TASK.md doesn't say which desk comes first when two have the same longest wait. I list them in alphabetical order, so the report never changes when the input lines are rearranged.

~~~
$ python3 queue_report.py tie.txt
north visits=1 longest=9
south visits=1 longest=9
skipped=0
~~~
EOF
sed -i 's/^@@/##/' NOTES.md
git add test_queue_report.py tie.txt NOTES.md
git commit -qm "Test the report and record the tie rule"
```

## Restored

The ferry office can run your report, see what each commit did and read why equal waits are listed the way they are. If they'd prefer another rule, there's one line to change and one test to update.

That's the end of the job-ready route. You have a shipped project, a README that works and practice at explaining your choices. No route can promise what an employer will decide. What you can control is keeping your work easy to check, and going back to the parts that felt slow.

## Explain

Your tests include one for the open case in `TASK.md`. Why keep it, when the page never asked for that behaviour?

Model answer: The test records a choice the requirements left to you. If someone changes the order later, by accident or on purpose, the test fails and shows that a decision is being changed.

1. The test proves your choice is what the office wanted.
   Why not: A test shows that the code does what you chose. Only the office can say what it wanted.
2. Without it, Python could return equal waits in a random order.
   Why not: The code decides the order. A test notices a change but doesn't cause or prevent one while the program runs.
3. Every line in the requirements needs its own test.
   Why not: Useful tests follow behaviour that could break, and this behaviour isn't in the requirements at all.
4. (correct) It turns your choice into something a later change can't alter unnoticed.
