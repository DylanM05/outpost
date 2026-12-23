---
id: a-separate-toolbox
kind: terminal
title: A separate toolbox
system: Parts bin
symbol: equipment
scene: files
skills: modules, shell
---

## Briefing

So far, fleet control has only used Python's own library and the workshop's modules. Next it needs **pytest**, a tool for testing code, written by other people. You'll use it in the next system. The relay already has a copy for the whole machine, but the valley runs another project on the same machine that needs a different version. Each project should have a toolbox of its own, and a list of what belongs in it.

## Objective

In `~/workshop`:

1. Make a virtual environment in a folder called `.venv`. Use `--without-pip`, because this relay has no network.
2. Run `pytest --version` to see which version the relay has. Then write a file `requirements.txt` with one line that pins it: `pytest==` followed by that version number.
3. Turn the environment on, and use `python` to print `sys.prefix`, the folder Python is running from. Report it.

## Concept

Code you install from other people comes in **packages**. If every project on a computer shares one set of packages, two projects can't use different versions of the same one. A **virtual environment** is a folder that gives one project its own Python and its own packages:

```bash
python3 -m venv --without-pip .venv
source .venv/bin/activate
```

`-m venv` runs the `venv` module that comes with Python. `.venv` is the usual folder name.

`source .venv/bin/activate` turns the environment on in this terminal. The prompt starts with `(.venv)`, and `python` now means the one in `.venv`. You can check:

```bash
python -c "import sys; print(sys.prefix)"
```

`-c` runs the text after it as a program. `deactivate` turns the environment off again. A new terminal starts with it off.

The new environment is empty. Try `python -c "import pytest"` while it's on, and you get a `ModuleNotFoundError`, even though the relay has pytest. That's the separation working.

**On your own computer**, leave out `--without-pip`. You then get **pip**, the tool that downloads and installs packages:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install pytest
```

pip gets packages from the internet, so it can't install anything on this relay. The missions after this one use the relay's own pytest, with no environment turned on. On Windows, the command to turn it on is different: `.venv\Scripts\activate`.

`requirements.txt` lists what the project needs, one package on each line. `==` **pins** an exact version, so everyone gets the same one:

```text
requests==2.32.3
```

Someone new to the project makes their own environment and runs `python -m pip install -r requirements.txt`. So `requirements.txt` goes in Git, and `.venv` doesn't. Add `.venv/` to `.gitignore`.

Packages run with your permissions, and anyone can publish one. Check the spelling of a name before you install it.

## Hints

1. Go to `~/workshop` first, so the folder and the file end up there. `ls -a` shows names that start with a dot.
2. Run `python3 -m venv --without-pip .venv`. Then `pytest --version` prints a name and a version number. Your file needs both, joined by `==`.
3. Write the file with `nano requirements.txt`. Then run `source .venv/bin/activate` and `python -c "import sys; print(sys.prefix)"`, and report the path it prints.

## Setup

```bash
mkdir workshop
cat > workshop/plates.py <<'EOF'
print("Kite (40 km/h, 90 min)")
print("Wren (50 km/h, 30 min)")
EOF
```

## Report

With the environment on, what does `sys.prefix` print?

```text
/home/ranger/workshop/.venv
```

## Checks

```python
VENV = "~/workshop/.venv"
check(
    "~/workshop/.venv is a virtual environment",
    lambda: is_file(VENV + "/pyvenv.cfg") and run(".venv/bin/python -c 'import sys; print(sys.prefix != sys.base_prefix)'", "~/workshop").out == "True\n",
    "Run python3 -m venv --without-pip .venv inside ~/workshop.",
)
expect(
    "requirements.txt pins the relay's version of pytest",
    lambda: [line.replace(" ", "").lower() for line in (read("~/workshop/requirements.txt") or "").splitlines() if line.strip() and not line.strip().startswith("#")],
    "pytest== and the version",
    "Write one line: pytest, two equals signs, and the number pytest --version prints.",
    accept=lambda lines: lines == ["pytest==" + __import__("pytest").__version__],
)
expect(
    "You reported where the environment's Python runs from",
    answer().rstrip("/"),
    "/home/ranger/workshop/.venv",
    "Turn the environment on with source .venv/bin/activate, then print sys.prefix with python.",
    accept=lambda given: given in ("/home/ranger/workshop/.venv", "~/workshop/.venv"),
    reveal=False,
)
```

## Solution

```bash
cd workshop
python3 -m venv --without-pip .venv
pytest --version
echo "pytest==$(pytest --version | cut -d' ' -f2)" > requirements.txt
cat requirements.txt
source .venv/bin/activate
python -c "import sys; print(sys.prefix)"
deactivate
```

## Restored

Fleet control has a toolbox of its own and a list of what goes in it. Whoever sets it up next, on any computer, can get the same tools without asking.
