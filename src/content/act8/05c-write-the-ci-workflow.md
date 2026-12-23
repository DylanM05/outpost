---
id: write-the-ci-workflow
kind: terminal
project: supply-desk
title: Write the CI workflow
system: Pipeline gate
symbol: equipment
scene: repo
repo: ~/supply-desk
skills: observability, testing
---

## Briefing

The supply desk is a small web service with good tests. Last week somebody forgot to run them before a merge. A machine should run them every time, so nobody has to remember. Someone started the file that sets this up and stopped halfway.

If you've worked on Job II, you know this project. If you haven't, that's fine: you only need to know that its tests run with `pytest`.

## Objective

Finish `.github/workflows/tests.yml` in `~/supply-desk`. It's a workflow file for GitHub Actions. The finished workflow must:

1. Run on every push and on every pull request, with no conditions on either.
2. Get the project's files with `actions/checkout`, before any step that needs them.
3. Install the packages listed in `requirements-dev.txt`.
4. Run all the tests with `pytest`. If a test fails, the workflow must fail.

Try it with `run-workflow .github/workflows/tests.yml` until it prints `PASSED`. Then commit the file. Leave the project's code and tests as they are.

## Concept

A CI service keeps its instructions in the repository, in a **workflow file**. GitHub looks for them in `.github/workflows/`. Here's one for a different job:

```yaml
name: Docs
on:
  push:
  schedule:
    - cron: "0 6 * * 1"
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Get the code
        uses: actions/checkout@v6
      - name: Build the pages
        run: python build_docs.py
```

- `on` lists what starts the workflow. `push:` with nothing after it means every push. The event for pull requests is called `pull_request`.
- `runs-on` picks the kind of machine. You get a new one each time, and your files aren't on it.
- `steps` run in order. `uses` runs a ready-made action, and `run` runs a shell command.
- A step fails when its command ends with an exit code other than 0. The steps after it don't run, and the job fails. `pytest` ends with a code other than 0 when a test fails, so you don't have to add anything for that.

The file is written in **YAML**. Spaces show what belongs to what, so line things up with care and never use tabs. Put quotes round a Python version. Without them, YAML reads `3.10` as the number 3.1.

**What `run-workflow` does.** It's a small script on this machine. It reads your file, makes an empty folder, and runs the steps there in order. For `actions/checkout` it copies the files of your last commit. Its `pip` downloads nothing and only makes `pytest` available, because this machine has no internet.

**What a hosted service does that it doesn't.** GitHub starts the workflow by itself when you push. It uses a new virtual machine with the system you asked for, installs the Python version you asked for, and downloads real packages. It shows the result on the pull request. It also understands much more of the workflow format than this script. And it only blocks a merge if the repository's rules say this check must pass.

## Hints

1. Run `run-workflow .github/workflows/tests.yml` first. Read which step failed and why. Then ask what a new, empty machine is missing at that point.
2. You need one more trigger and three more steps: get the code, install, test. On your own machine you'd type `python -m pip install -r requirements-dev.txt` and then `pytest`.
3. Put `- uses: actions/checkout@v6` first in `steps`. After the Python step, add `- run: python -m pip install -r requirements-dev.txt` and `- run: python -m pytest`, all indented the same. Add `pull_request:` under `push:`.

## Root setup

```bash
cat > /usr/local/bin/run-workflow <<'PYTHON'
#!/usr/bin/python3
"""run-workflow FILE: run the steps of a CI workflow on this machine.

A small stand-in for a hosted CI service. It understands only the parts
of a workflow file that this repair needs, and says so when it meets more.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile


class Problem(Exception):
    pass


def scalar(text, number):
    text = text.strip()
    if text[:1] in "\"'" and text:
        end = text.find(text[0], 1)
        if end < 0:
            raise Problem(f"line {number}: the quote is never closed")
        return text[1:end]
    text = re.split(r"\s#", " " + text)[0].strip()
    if text.startswith("[") and text.endswith("]"):
        return [scalar(part, number) for part in text[1:-1].split(",") if part.strip()]
    if text[:1] in ("{", "[", "&", "*"):
        raise Problem(f"line {number}: this script can't read {text}")
    return {"": None, "true": True, "false": False}.get(text, text)


def parse(text):
    """Read the YAML used in simple workflows: mappings, lists and | blocks."""
    lines = text.split("\n")
    at = 0

    def indent(line):
        return len(line) - len(line.lstrip(" "))

    def skip():
        nonlocal at
        while at < len(lines) and (not lines[at].strip() or lines[at].lstrip().startswith("#")):
            at += 1
        if at < len(lines) and "\t" in lines[at][:len(lines[at]) - len(lines[at].lstrip())]:
            raise Problem(f"line {at + 1}: indent with spaces, not tabs")
        return at < len(lines)

    def block(parent, folded):
        nonlocal at
        found = []
        while at < len(lines) and (not lines[at].strip() or indent(lines[at]) > parent):
            found.append(lines[at])
            at += 1
        depth = min((indent(line) for line in found if line.strip()), default=0)
        return (" " if folded else "\n").join(line[depth:] for line in found).strip() + "\n"

    def node(depth):
        nonlocal at
        return items(depth) if re.match(r"-(\s|$)", lines[at].lstrip()) else mapping(depth)

    def items(depth):
        nonlocal at
        found = []
        while skip() and indent(lines[at]) == depth and re.match(r"-(\s|$)", lines[at].lstrip()):
            rest = lines[at][depth + 1:]
            if not rest.strip():
                at += 1
                found.append(node(indent(lines[at])) if skip() and indent(lines[at]) > depth else None)
            elif re.match(r"\s+[\w-]+:(\s|$)", rest):
                lines[at] = " " * (depth + 1) + rest
                found.append(mapping(indent(lines[at])))
            else:
                found.append(scalar(rest, at + 1))
                at += 1
        return found

    def mapping(depth):
        nonlocal at
        found = {}
        while skip() and indent(lines[at]) == depth:
            number = at + 1
            match = re.match(r"([\w-]+):(?:\s+(.*))?$", lines[at].strip())
            if not match:
                raise Problem(f"line {number}: expected a name and a colon, found: {lines[at].strip()}")
            key, value = match.group(1), (match.group(2) or "").strip()
            if key in found:
                raise Problem(f"line {number}: {key} appears twice")
            at += 1
            if re.match(r"[|>][+-]?(\s+#.*)?$", value):
                found[key] = block(depth, value[0] == ">")
            elif value and not value.startswith("#"):
                found[key] = scalar(value, number)
            elif skip() and (indent(lines[at]) > depth or
                             indent(lines[at]) == depth and lines[at].lstrip().startswith("- ")):
                found[key] = node(indent(lines[at]))
            else:
                found[key] = None
        if at < len(lines) and skip() and indent(lines[at]) > depth:
            raise Problem(f"line {at + 1}: the spaces at the start don't line up with the lines above")
        return found

    if not skip():
        raise Problem("the file is empty")
    result = node(indent(lines[at]))
    if skip():
        raise Problem(f"line {at + 1}: the spaces at the start don't line up with the lines above")
    return result


def only(what, found, known):
    if not isinstance(found, dict):
        raise Problem(f"{what} should hold names and values")
    for key in found:
        if key not in known:
            raise Problem(f"{what} has '{key}', which this script doesn't understand")


def load(path):
    with open(path) as file:
        flow = parse(file.read())
    only("the workflow", flow, ("name", "on", "permissions", "jobs"))
    on = flow.get("on")
    flow["on"] = {on: None} if isinstance(on, str) else dict.fromkeys(on) if isinstance(on, list) else on or {}
    if not flow["on"]:
        raise Problem("the workflow needs 'on', which says when it runs")
    if not isinstance(flow.get("jobs"), dict):
        raise Problem("the workflow needs 'jobs'")
    for name, job in flow["jobs"].items():
        only(f"job {name}", job, ("name", "runs-on", "steps", "permissions", "timeout-minutes"))
        if not job.get("runs-on"):
            raise Problem(f"job {name} needs 'runs-on', which says what kind of machine to use")
        if not isinstance(job.get("steps"), list) or not job["steps"]:
            raise Problem(f"job {name} needs a list of 'steps'")
        for number, step in enumerate(job["steps"], 1):
            only(f"step {number}", step, ("name", "id", "uses", "with", "run", "shell", "timeout-minutes", "continue-on-error"))
            if bool(step.get("uses")) == bool(step.get("run")):
                raise Problem(f"step {number} needs either 'uses' or 'run'")
    return flow


PIP = """#!/bin/bash
# A stand-in for pip. Nothing is downloaded: it only unlocks this machine's pytest.
[ "$1" = install ] || { echo "This pip only knows install."; exit 1; }
shift
names=()
while [ $# -gt 0 ]; do
    case "$1" in
        -r|--requirement)
            [ -f "$2" ] || { echo "ERROR: Could not open requirements file: $2"; exit 1; }
            while read -r line; do line=${line%%#*}; [ -z "${line// }" ] || names+=("$line"); done < <(cat "$2"; echo)
            shift ;;
        -*) ;;
        *) names+=("$1") ;;
    esac
    shift
done
[ ${#names[@]} -gt 0 ] || { echo "ERROR: You must give at least one requirement to install"; exit 1; }
for name in "${names[@]}"; do
    case "$(echo "$name" | sed 's/[^A-Za-z0-9_.-].*//')" in
        pip) ;;
        pytest) touch "$TOOLS/installed" ;;
        *) echo "ERROR: this stand-in for pip only has pytest, not $name"; exit 1 ;;
    esac
    echo "Installed $name"
done
"""
# With QUICK_REHEARSAL set, pytest only says it was called. The mission's
# checks use that to see which steps run without waiting for the tests twice.
PYTHON = """#!/bin/bash
if [ "$1" = -m ] && [ "$2" = pip ]; then shift 2; exec pip "$@"; fi
if [ "$1" = -m ] && [ "$2" = pytest ] && [ ! -f "$TOOLS/installed" ]; then echo "python: No module named pytest" >&2; exit 1; fi
if [ "$1" = -m ] && [ "$2" = pytest ] && [ -n "$QUICK_REHEARSAL" ]; then exec pytest; fi
exec REAL "$@"
"""
PYTEST = """#!/bin/bash
[ -f "$TOOLS/installed" ] || { echo "pytest: command not found" >&2; exit 127; }
[ -z "$QUICK_REHEARSAL" ] || { echo "pytest was called"; exit 0; }
exec REAL "$@"
"""


def machine(tools):
    """Commands a fresh machine would have. pytest isn't one of them."""
    python = PYTHON.replace("REAL", sys.executable)
    pytest = PYTEST.replace("REAL", shutil.which("pytest") or "/usr/bin/pytest")
    for name, text in (("pip", PIP), ("pip3", PIP), ("python", python), ("python3", python), ("pytest", pytest)):
        path = os.path.join(tools, name)
        with open(path, "w") as file:
            file.write(text)
        os.chmod(path, 0o755)
    return dict(os.environ, PATH=tools + ":" + os.environ["PATH"], TOOLS=tools, CI="true", PYTHONDONTWRITEBYTECODE="1")


def use(step, work):
    action = step["uses"].split("@")[0]
    if action == "actions/checkout":
        done = subprocess.run("set -o pipefail; git archive HEAD | tar -x -C " + work, shell=True, executable="/bin/bash")
        print("  copied the files of the last commit")
        return done.returncode
    if action == "actions/setup-python":
        print("  using the Python that's already on this machine")
        return 0
    raise Problem(f"this script doesn't have the action {step['uses']}")


def run_job(name, job):
    print(f"Job {name}, starting in an empty folder")
    with tempfile.TemporaryDirectory() as place:
        work, tools = os.path.join(place, "work"), os.path.join(place, "tools")
        os.mkdir(work)
        os.mkdir(tools)
        env = machine(tools)
        for number, step in enumerate(job["steps"], 1):
            title = step.get("name") or step.get("uses") or step["run"].strip().split("\n")[0]
            print(f"\nStep {number}: {title}", flush=True)
            if step.get("uses"):
                code = use(step, work)
            else:
                for line in filter(str.strip, step["run"].split("\n")):
                    print("  $ " + line, flush=True)
                code = subprocess.run(["bash", "-e", "-c", step["run"]], cwd=work, env=env, stderr=subprocess.STDOUT).returncode
            if code:
                print(f"  exit code {code}")
                if step.get("continue-on-error") is not True:
                    print(f"\nFAILED at step {number}. Later steps didn't run.")
                    return False
    print("\nPASSED")
    return True


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--json":
        print(json.dumps(load(sys.argv[2])))
        return 0
    if len(sys.argv) != 2:
        print("Usage: run-workflow .github/workflows/tests.yml")
        return 2
    flow = load(sys.argv[1])
    print("Runs on:", ", ".join(flow["on"]))
    return 0 if all([run_job(name, job) for name, job in flow["jobs"].items()]) else 1


try:
    sys.exit(main())
except FileNotFoundError as problem:
    print(f"There's no file called {problem.filename}")
    sys.exit(2)
except Problem as problem:
    print(f"Can't run this workflow: {problem}")
    sys.exit(2)
PYTHON
chmod 755 /usr/local/bin/run-workflow
```

## Setup

```bash
player_git
cd supply-desk
printf '%s\n' '__pycache__/' '.pytest_cache/' 'supply.db' 'server.log' > .gitignore
git init -q
# The last row of the stock list arrives with the last commit.
cp data/items.csv ../items.full
sed -i '$d' data/items.csv
git add .gitignore data supplydesk/__init__.py supplydesk/store.py
commit_as "Ines Varga" "2026-10-05 09:10" "Keep the stock list in SQLite"
git add supplydesk/paging.py test_paging.py
commit_as "Ines Varga" "2026-10-06 14:32" "Split long lists into pages"
git add supplydesk/server.py supplydesk/__main__.py test_server.py
commit_as "Ines Varga" "2026-10-08 11:05" "Answer requests for items"
git add README.md
commit_as "Ines Varga" "2026-10-09 16:20" "Explain how to run the desk"
mv ../items.full data/items.csv
git add data
commit_as "Mara Okafor" "2026-12-14 08:45" "Add water filters to the stock list"
# The fix from the last mission, merged.
cat >> test_paging.py <<'EOF'


def test_one_item_on_the_last_page():
    assert next_page(4, 10, 41) == 5
    assert next_page(5, 10, 41) is None
EOF
sed -i '/last_row = total - 1/d; s/page \* per_page < last_row/page * per_page < total/' supplydesk/paging.py
git add .
commit_as Ranger "2026-12-15 10:30" "Offer the last page when it holds one item"
echo pytest > requirements-dev.txt
git add requirements-dev.txt
commit_as "Mara Okafor" "2026-12-16 09:05" "List the packages the tests need"
mkdir -p .github/workflows
cat > .github/workflows/tests.yml <<'EOF'
name: Tests

on:
  push:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.14"
      # Still to do: get the code, install what the tests need, run them.
EOF
```

## Checks

```python
import json

PROJECT = "~/supply-desk"
FLOW = ".github/workflows/tests.yml"
built = committed(PROJECT)

check("The workflow is committed", built is not None and FLOW in tracked(PROJECT) and show(PROJECT, "HEAD", FLOW) == read(PROJECT + "/" + FLOW),
      "Commit .github/workflows/tests.yml once it passes, without later changes left over.")
START = next((commit["hash"] for commit in commits(PROJECT) if commit["message"] == "List the packages the tests need"), "HEAD")
expect("The code and tests are unchanged", lambda: [name for name in git("diff --name-only " + START, PROJECT).split() if name != FLOW], [],
       "This repair only needs the workflow file.")

parsed = run("run-workflow --json " + FLOW, cwd=built or PROJECT)
flow = json.loads(parsed.out) if parsed.code == 0 else {"on": {}, "jobs": {}}
check("The file can be read", parsed.code == 0, parsed.out.strip())
for event, words in (("push", "every push"), ("pull_request", "every pull request")):
    check(f"It runs on {words}", event in flow["on"] and flow["on"][event] in (None, ""),
          f"Put {event}: under on, with nothing after the colon.")

def rehearse(changes, quick=True):
    # Runs the committed workflow on a copy of the project with some files changed.
    # Starting pytest is slow here, so only one rehearsal runs the real thing.
    folder = copy_of(built, changes)
    ready = run("git init -q && git add -A && git -c user.name=Check -c user.email=check@kestrel.ridge commit -qm Check", cwd=folder)
    return run(("QUICK_REHEARSAL=1 " if quick else "") + "run-workflow " + FLOW, cwd=folder, timeout=90) if ready.code == 0 else ready

def last_lines(done):
    return "\n".join((done.out + done.err).strip().split("\n")[-6:])

good = rehearse({}) if built else None
check("Every step up to the tests works", good is not None and good.code == 0 and "pytest was called" in good.out,
      (last_lines(good) if good.code else "Add a step that runs pytest.") if good else "Commit the workflow first.")
broken = rehearse({"test_outpost_late.py": "def test_added_later():\n    assert 1 == 2\n"}, quick=False) if good and good.code == 0 else None
check("The workflow fails when any test fails", broken is not None and broken.code == 1 and "test_added_later" in broken.out,
      "Run all the tests, and let a failing pytest end the step with its own exit code." if broken else "Get the workflow to pass first.")
```

## Hidden checks

```python
unlisted = rehearse({"requirements-dev.txt": "pip\n"}) if good and good.code == 0 else None
check("It installs what requirements-dev.txt lists", unlisted is not None and unlisted.code == 1,
      "Install from the file with -r, so the workflow follows when the list changes.")
```

## Solution

```bash
cd supply-desk
run-workflow .github/workflows/tests.yml
# An unattended equivalent of the nano edit.
cat > .github/workflows/tests.yml <<'EOF'
name: Tests

on:
  push:
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Get the code
        uses: actions/checkout@v6
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.14"
      - name: Install the test packages
        run: python -m pip install -r requirements-dev.txt
      - name: Run the tests
        run: python -m pytest
EOF
run-workflow .github/workflows/tests.yml
git add .github
git commit -m "Run the tests on every push and pull request"
```

## Restored

The next push gets its answer from a machine that never forgets. When a test breaks, everyone sees it before the merge and not after.

## Explain

Someone gets tired of a red cross and changes the last step to `pytest || true`. What happens the next time a test fails?

Model answer: `||` runs `true` when `pytest` fails, and `true` always ends with exit code 0. The step counts as passed, so the workflow goes green with a broken test in its log. The check is still there, but it can't stop anything.

1. The workflow skips the tests.
   Why not: The tests still run, and the failure is in the log. Only the result of the step is lost.
2. (correct) The step ends with exit code 0, so the workflow passes with a failing test.
3. `pytest` tries again until the tests pass.
   Why not: `||` runs the second command once. It doesn't repeat the first.
4. The workflow fails, but the merge goes ahead.
   Why not: The workflow doesn't fail at all, because the service only sees the exit code of the whole command.
