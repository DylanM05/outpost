---
id: prove-it-with-tests
kind: terminal
title: Prove it with tests
system: Project tests
symbol: controller
scene: files
skills: testing, commits
---

## Root setup

```bash
cd /opt
mkdir -p outpost/reference/{fieldlog,stockroom,tides}
cd outpost/reference
cat > fieldlog/core.py <<'PY'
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
cat > stockroom/core.py <<'PY'
import json

def load(path):
    with open(path) as f:
        return json.load(f)

def adjust(stock, item, change):
    count = stock.get(item, 0) + change
    if count < 0:
        raise ValueError("negative count")
    return {**stock, item: count}
PY
cat > tides/core.py <<'PY'
def read_levels(path):
    rows = []
    with open(path) as f:
        for line in f:
            name, value = line.strip().split(",")
            rows.append((name, float(value)))
    return rows

def alerts(levels, limit):
    return [name for name, value in levels if value > limit]
PY
```

## Checks

```python
import ast
project = "~/project"
brief = PROJECT_START["brief"]
check("Original brief", brief == (read(project + "/brief.txt") or "").strip(), "Keep the original brief. To switch, return to Choose your project.")
known = brief in ("fieldlog", "stockroom", "tides")
check("Project selected", known or brief == "own", "Check the name in brief.txt.")
head = rev(project)
check("New checkpoint", head and head != PROJECT_START["base"], "Commit your tests in ~/project.")
# Submit grades a fresh copy of the last commit, not the working folder.
snap = committed(project) or "/nonexistent"
source = read(snap + "/test_core.py") or ""
try:
    names = {node.name for node in ast.parse(source).body
             if isinstance(node, ast.FunctionDef) and node.name.startswith("test_")}
except SyntaxError:
    names = set()
results = tests_in(copy_of(snap)) if is_dir(snap) else {}
minimum = 5 if brief == "own" else 1
ready = check("Tests in test_core.py", len(names) >= minimum, f"Write at least {minimum} test_ functions in test_core.py.")
passed = check("Your tests pass", names and names <= results.keys() and all(v == "passed" for v in results.values()), "Run pytest in ~/project. Use plain functions with no arguments.")
if brief == "own":
    check("Broken-version checks need a known design. Your own project is checked on its own tests.", True)
```

## Hidden checks

```python
if known and ready and passed:
    changes = {
        "fieldlog": [
            ("entries if", "entries[:-1] if"),
            ("word.lower()", "word"),
            ("return []", "raise FileNotFoundError"),
            ('raise ValueError("empty note")', 'return {}')],
        "stockroom": [
            ("+ change", "+ change + 1"),
            ("count < 0", "count <= 0"),
            ("stock.get(item, 0)", "stock[item]"),
            ("raise ValueError(\"negative count\")", "return stock")],
        "tides": [
            ("return rows", "return rows[:-1]"),
            ("value > limit", "value >= limit"),
            ("return [name", "return None if not levels else [name"),
            ("rows.append((name, float(value)))", "try: rows.append((name, float(value)))\n            except ValueError: pass")],
    }
    reference = copy_of("/opt/outpost/reference/" + brief, {"test_core.py": source})
    normal = tests_in(copy_of(reference))
    failed = sorted((names - normal.keys()) | {name for name, result in normal.items() if result != "passed"})
    if check("Same tests pass on the reference", not failed,
             "Check " + ", ".join(failed) + ". Use only the public functions and inputs described in Build the core."):
        for number, (old, new) in enumerate(changes[brief], 1):
            broken = tests_in(mutant(reference, "core.py", old, new))
            check(f"Broken version {number} caught", any(broken.get(name, "").startswith("failed:") for name in names),
                  "Try the last record, a comparison boundary, empty input or a rejected value.")
```

## Solution

```bash
cd ~/project
cat > test_core.py <<'PY'
from core import add_entry, search
from tempfile import TemporaryDirectory

def test_empty_search():
    with TemporaryDirectory() as folder: assert search(folder + "/log", "") == []
def test_add_returns_entry():
    with TemporaryDirectory() as folder: assert add_entry(folder + "/log", "Ice", ["red"]) == {"text": "Ice", "tags": ["red"]}
def test_search_ignores_case():
    with TemporaryDirectory() as folder:
        add_entry(folder + "/log", "New ice", [])
        assert search(folder + "/log", "ICE")[0]["text"] == "New ice"
def test_search_all():
    with TemporaryDirectory() as folder:
        add_entry(folder + "/log", "Ice", []); add_entry(folder + "/log", "Rain", [])
        assert len(search(folder + "/log", "")) == 2
def test_blank_rejected():
    with TemporaryDirectory() as folder:
        try: add_entry(folder + "/log", " ", [])
        except ValueError: return
        assert False
PY
git add test_core.py && git commit -qm "Prove the core with tests"
```

## Briefing

A note can disappear even when the command says it saved it. Give the next shift a way to spot a broken version.

## Objective

Write plain `test_` functions with no arguments in `~/project/test_core.py`. Run `pytest`. All tests must pass on your code. Commit `test_core.py` before you submit.

For a named brief, import only the public functions from `core` and make your own data in a temporary folder. Your tests must also pass on a correct reference and catch four broken versions. Try these cases for your brief.

- **fieldlog**. Search a missing file, find the last of two entries, match `ICE` in `New ice`, and reject whitespace-only text with `ValueError`.
- **stockroom**. Add to an empty stock, check an exact count, reach zero and reject negative counts with `ValueError`.
- **tides**. Read the last row, exclude an equal level, call `alerts([], 2)` and reject a bad number with `ValueError`.
- **own**. Write at least five passing tests of your design. Broken-version checks need a known design. Your own project is checked on its own tests.

## Concept

A test earns its keep when a mistake makes it fail. If you’ve played *Prove the interlock* or *Prove the snow line*, use the same trick here. What input would expose a wrong comparison? Submit runs the tests in your last commit against fresh copies, so commit them first. Use `tempfile.TemporaryDirectory` for files. The checker calls functions directly, so pytest fixtures such as `tmp_path` are unavailable.

## Hints

1. Start with an example you already tried at the command line. Turn the expected result into an `assert`.
2. Use `with TemporaryDirectory() as folder:` and a path like `folder + "/log"` so each test starts fresh.
3. Import `pytest` and wrap a forbidden call in `with pytest.raises(ValueError):`. Put just that call inside the block.

## Restored

The next shift can check the project before changing it.
