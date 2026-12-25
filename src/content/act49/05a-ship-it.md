---
id: ship-it
kind: terminal
title: Ship it
system: Project release
symbol: controller
scene: files
skills: testing, commits, python-cli
assessment: true
---

## Briefing

The rangers want the tool on every station by morning. A release is a promise: anyone who checks out `v1.0` can follow your README and it works.

## Objective

Finish the project in `~/project` and release it as `v1.0`.

- `README.md` has a code block under `## How to run it` with one to four commands, including one that runs your tool (`fieldlog.py`, `stockroom.py`, `tides.py` or `own.py`). Each must work from a fresh copy of the release. For **tides**, commit a small sample file that your commands use.
- Your tests in `test_core.py` pass. For **own**, keep at least five.
- Nothing is left uncommitted. List data files your tool writes, like `notes.jsonl`, in `.gitignore`.
- An **annotated** tag `v1.0` points at your last commit.

For a named brief, Submit also runs the original acceptance tests from *Build the core* on the release.

## Concept

A tag stays on one commit while your branch moves on. Once other people use a release, leave its tag alone and make a new one for the next version. A lightweight tag is just a name. An annotated tag (`git tag -a v1.0 -m "First release"`) also records who tagged it, when and why, which is what teams use for releases. Check it with `git show v1.0`.

Submit grades a fresh copy of the commit `v1.0` points at. Run `git status` before you tag: anything it lists isn't in the release.

## Hints

1. Run each README command yourself in a fresh copy: `git clone -q ~/project /tmp/check && cd /tmp/check`.
2. `git status --short` shows what's left. Add `notes.jsonl` and `__pycache__/` to `.gitignore`, then commit.
3. If you tagged too early, run `git tag -d v1.0`, commit the fix, then `git tag -a v1.0 -m "First release"` again.

## Checks

```python
import re
project = "~/project"
# Without a local checkpoint the player builds here, so take the committed brief.
brief = PROJECT_START["brief"] or (show(project, "HEAD", "brief.txt") or "").strip()
check("Original brief", brief == (read(project + "/brief.txt") or "").strip(), "Keep the original brief. To switch, return to Choose your project.")
known = brief in ("fieldlog", "stockroom", "tides")
check("Project selected", known or brief == "own", "Check brief.txt against the four choices.")
check("Your own project", not PROJECT_START.get("example"), "This project began from the fieldlog example. Ship the project you built, starting from Choose your project.")
tag = rev(project, "v1.0")
kind = run("git cat-file -t v1.0", project).out.strip() if is_repo(project) else ""
check("Annotated tag v1.0", tag and kind == "tag", "Tag your last commit with git tag -a v1.0 -m 'First release'.")
check("Tag on the latest commit", tag and tag == rev(project), "Commit everything first, then tag. To move the tag, run git tag -d v1.0 and tag again.")
left = [line for line in status(project) if "__pycache__/" not in line and ".pytest_cache/" not in line]
check("Nothing left uncommitted", is_repo(project) and not left, "Commit your changes, or list data files in .gitignore.")
# Submit grades a fresh copy of the release, not the working folder.
snap = committed(project, "v1.0") or "/nonexistent"
results = tests_in(copy_of(snap)) if is_dir(snap) else {}
tests = [name for name in results if not name.startswith("_")]
minimum = 5 if brief == "own" else 1
check("Your tests pass", len(tests) >= minimum and all(v == "passed" for v in results.values()), f"Commit at least {minimum} passing test functions in test_core.py before you tag.")
readme = read(snap + "/README.md") or ""
parts = re.split(r"(?m)^## +(.+?) *$", readme)
section = dict(zip(parts[1::2], parts[2::2])).get("How to run it", "")
fence = "(?:" + "`" * 3 + "|~~~)"
commands = [line.strip().removeprefix("$ ") for block in re.findall(fence + r"[^\n]*\n(.*?)" + fence, section, re.S)
            for line in block.splitlines() if line.strip() and not line.strip().startswith("#")]
if check("Commands in the README", 0 < len(commands) <= 4, "Put one to four commands in a code block under ## How to run it."):
    script = brief + ".py"
    check("README runs " + script, any(script in command for command in commands), "Show how to run " + script + " under ## How to run it.")
    folder = copy_of(snap)
    for command in commands:
        check("README runs: " + command, run(command, folder, timeout=20).code == 0, "Run it in a fresh clone of the release. Commit any file it needs.")
```

## Hidden checks

```python
if known and is_file(snap + "/core.py"):
    cases = {
        "fieldlog": """
def test_log():
    from core import add_entry, search
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as folder:
        p = folder + "/log"
        assert search(p, "") == []
        a = add_entry(p, "New ice", ["red"])
        assert a == {"text": "New ice", "tags": ["red"]}
        b = add_entry(p, "Rain", [])
        assert search(p, "ICE") == [a]
        assert search(p, "") == [a, b]
        import pytest
        with pytest.raises(ValueError):
            add_entry(p, " ", [])
""",
        "stockroom": """
def test_stock():
    from core import load, adjust
    import pytest
    with open("sample.json", "w") as f:
        f.write('{"oats":2}')
    stock = load("sample.json")
    assert stock == {"oats":2}
    assert adjust(stock, "oil", 1) == {"oats":2,"oil":1}
    assert adjust({"oats":2}, "oats", -2) == {"oats":0}
    with pytest.raises(ValueError):
        adjust({}, "oil", -1)
""",
        "tides": """
def test_levels():
    from core import read_levels, alerts
    import pytest
    with open("sample.csv", "w") as f:
        print("W,2.5", "E,3", sep=chr(10), file=f)
    rows = read_levels("sample.csv")
    assert rows == [("W",2.5),("E",3.0)]
    assert alerts(rows, 2.5) == ["E"]
    assert alerts([], 2.5) == []
    with open("sample.csv", "w") as f:
        print("W,x", file=f)
    with pytest.raises(ValueError):
        read_levels("sample.csv")
"""}
    results = tests_in(copy_of(snap, {"test_outpost_accept.py": cases[brief]}))
    check("Core still matches the brief", results.get({"fieldlog":"test_log","stockroom":"test_stock","tides":"test_levels"}[brief]) == "passed", "Run the examples from Build the core against your release.")
```

## Solution

```bash
cd ~/project
printf '%s\n' notes.jsonl __pycache__/ .pytest_cache/ > .gitignore
printf '%s\n' '## What it does' 'Save and search field notes.' '' '## How to run it' '~~~bash' 'python3 fieldlog.py add "Blue ice"' 'python3 fieldlog.py search ice' 'python3 fieldlog.py list' '~~~' '' '## Not building yet' 'Sharing notes between stations.' > README.md
git add .gitignore README.md
git commit -qm "Document how to run the field log"
git tag -a v1.0 -m "First release"
```

## Restored

Your project ships as `v1.0`. You chose a project, planned it, built it, proved it with tests and released it.

Your project is saved in this browser. Choose **Download files** above the terminal to keep a copy, with its Git history and the `v1.0` tag.

To show it to someone, put it online. Unzip the download, create an empty repository on a code hosting site and open a terminal in the project folder. Run `git remote add origin` followed by the repository’s address, then `git push -u origin main` and `git push origin v1.0`. A branch push leaves the tag behind, so the tag needs its own.

The last stop on the job-ready route is The hiring desk. You’ll practise presenting a project and explaining one of its decisions, then try some interview exercises. The same README sections will suit the tool you just shipped.

Check the Station Atlas for any main road stops you skipped.

## Explain

You fix a README command and commit the fix after tagging `v1.0`. Why does a fresh copy of `v1.0` still show the old command?

Model answer: The tag still names the earlier commit. A new commit advances the branch, while someone checking out the tag sees the files as they were at release time.

1. A fresh copy reads the README from your working folder.
   Why not: A checkout of the tag uses committed files from the tagged revision.
2. Annotated tags store only the release message.
   Why not: An annotated tag also points to a specific Git object, here a commit.
3. (correct) The new commit moved the branch but left the tag in place.
