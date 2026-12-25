---
id: build-the-core
kind: terminal
title: Build the core
system: Project build
symbol: equipment
scene: files
skills: modules, commits
---

## Checks

```python
project = "~/project"
brief = PROJECT_START["brief"]
check("Original brief", brief == (read(project + "/brief.txt") or "").strip(), "Keep the original brief. To switch, return to Choose your project.")
known = brief in ("fieldlog", "stockroom", "tides")
check("Project selected", known or brief == "own", "Check brief.txt against the four choices.")
head = rev(project)
check("New checkpoint", head and head != PROJECT_START["base"], "Commit this step in ~/project.")
# Submit grades a fresh copy of the last commit, not the working folder.
snap = committed(project) or "/nonexistent"
check("Core file committed", is_file(snap + "/core.py"), "Write core.py in ~/project and commit it.")
if brief == "own":
    check("Help works", run("python3 core.py --help", snap, timeout=30).code == 0, "Give core.py a --help option and commit it.")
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
    check("Core matches the brief", results.get({"fieldlog":"test_log","stockroom":"test_stock","tides":"test_levels"}[brief]) == "passed", "Check the examples, empty input and error cases.")
```

## Solution

```bash
cd ~/project
cat > core.py <<'PY'
from pathlib import Path
import json

def add_entry(path, text, tags):
    if not text.strip():
        raise ValueError("empty note")
    entry = {"text": text, "tags": tags}
    with open(path, "a") as f:
        print(json.dumps(entry), file=f)
    return entry

def search(path, word):
    if not Path(path).exists():
        return []
    with open(path) as f:
        entries = [json.loads(line) for line in f]
    return [e for e in entries if word.lower() in e["text"].lower()]
PY
git add core.py && git commit -qm 'Store and find notes'
```

## Briefing

A ranger should be able to use your tool from another Python program. Start with the functions. The terminal command comes next.

## Objective

Run `cd ~/project` and `cat brief.txt`. Write `core.py` for **your choice only**. Commit it.

- **fieldlog**. `add_entry(path, text, tags)` appends and returns a dictionary like `{"text": "New ice", "tags": ["red"]}`. Reject blank or whitespace-only text with `ValueError`. `search(path, word)` returns entries whose text contains the word, ignoring case, in insertion order. An empty word matches all. A missing file gives `[]`.
- **stockroom**. `load(path)` reads an existing file containing a JSON object like `{"oats": 2}` into a dictionary. `adjust(stock, item, change)` returns the updated dictionary. Use its return value. The input may or may not change. Start unknown items at zero, keep items that reach zero and raise `ValueError` below zero.
- **tides**. `read_levels(path)` reads a file with one reading like `W,2.5` on each line into a list of `(name, float)` pairs. The file has no header and no blank lines. Raise `ValueError` for bad numbers. `alerts(levels, limit)` returns names strictly above the limit, in file order. An empty list gives `[]`.
- **own**. Write one useful function for your idea. Make `python3 core.py --help` exit successfully. You choose the inputs and outputs.

## Concept

Keep the command line separate from the rules. Try `python3 -c 'import core'`. Importing the module should leave the terminal quiet. Submit tries the functions on a fresh copy of your last commit for a named brief, so commit before you submit. For your own idea it checks the file, help and commit.

## Hints

1. Try one normal example in `python3` before working on the boundary cases.
2. For notes, write one `json.dumps(entry)` per line in append mode. For stock use `stock.get(item, 0)`. For tides split each line on the comma.
3. Keep command handling under `if __name__ == "__main__":`. Finish with `git add core.py` and `git commit -m "Build the core"`.

## Restored

The desk can call your code from a second program.
