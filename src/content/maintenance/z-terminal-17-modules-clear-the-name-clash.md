---
id: review-terminal-modules-clear-the-name-clash
kind: terminal
title: Clear the name clash
system: Module upkeep
symbol: equipment
scene: files
skills: modules
reviewSkill: modules
prerequisite: a-folder-of-parts
---

## Briefing

`report.py` in `~/survey` worked for months. It uses `mean` from Python's own `statistics` module. Then somebody added a small file of site counts to the folder, and the report stopped with an `ImportError`.

## Objective

In `~/survey`, get both programs working:

- `python3 report.py` prints `Mean depth: 15`.
- `python3 tally.py` prints `Sites: 3`.

Rename the crew's own `statistics.py` to `sites.py`, and update the program that uses it. Don't change `report.py`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Run `python3 report.py` and read the whole error. Which file did Python import `statistics` from?
2. Python looks in the program's own folder before its library, so the crew's file hides Python's module.
3. `mv statistics.py sites.py` renames the file. Then change the import in `tally.py` to `from sites import count_sites`.

## Setup

```bash
mkdir survey
cat > survey/statistics.py <<'EOF'
# Counts the sites in a survey.


def count_sites(depths):
    return len(depths)
EOF
cat > survey/tally.py <<'EOF'
from statistics import count_sites

print("Sites:", count_sites([12, 18, 15]))
EOF
cat > survey/report.py <<'EOF'
from statistics import mean

print("Mean depth:", mean([12, 18, 15]))
EOF
```

## Checks

```python
SURVEY = "~/survey"
REPORT = "from statistics import mean\n\nprint(\"Mean depth:\", mean([12, 18, 15]))\n"
expect("python3 report.py", lambda: run("python3 report.py", SURVEY).out, "Mean depth: 15\n", "Rename the crew's statistics.py, so Python finds its own module.")
expect("python3 tally.py", lambda: run("python3 tally.py", SURVEY).out, "Sites: 3\n", "Import count_sites from the file's new name.")
check(
    "The crew's module is now sites.py",
    lambda: "def count_sites" in (read(SURVEY + "/sites.py") or "") and not exists(SURVEY + "/statistics.py"),
    "Rename statistics.py to sites.py. Don't keep a copy under the old name.",
)
check("tally.py uses the module", lambda: "def count_sites" not in (read(SURVEY + "/tally.py") or "def count_sites"), "Import the function. Don't copy it into tally.py.")
expect("report.py is unchanged", lambda: read(SURVEY + "/report.py"), REPORT, "report.py was right all along. Start over to get it back.")
```

## Solution

```bash
cd survey
python3 report.py
mv statistics.py sites.py
# A player changes the import in nano.
sed -i 's/from statistics import/from sites import/' tally.py
python3 report.py
python3 tally.py
```

## Restored

The report works again without a single change to it. The crew adds a note by the door: check Python's library before you name a file.
