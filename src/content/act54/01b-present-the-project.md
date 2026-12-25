---
id: present-the-project
kind: terminal
title: Present the project
system: Evidence board
symbol: instrument
scene: files
skills: interviewing, programs
---

## Briefing

Someone opens `frostwatch` to see how you work. The tool is fine. Its README isn't: it brags, its command fails and its example is wrong. Rewrite it so a stranger can understand the project, run it and see why it was built this way.

## Objective

Read the code in `~/frostwatch`, then rewrite `README.md`. Change only that file. Use these five headings, each starting with `## `:

- **`## What it does`**. At least one sentence of eight words or more that says what goes in and what comes out.
- **`## How to run it`**. A code block with one to four commands, at least one of which runs `frostwatch.py`.
- **`## Example`**. A code block with a line that starts with `$ `, then a command that runs `frostwatch.py`, then exactly what it prints.
- **`## Design decision`**. Three lines that begin `Decision:`, `Alternative:` and `Trade-off:`, with at least five words after each. Choose something the code really does.
- **`## How to run the tests`**. A code block with one command, `pytest` or `python3 -m pytest`. It needs no options.

Start and end each code block with a line of three backticks or `~~~`. Check runs the commands for the tool one at a time, each from a fresh copy of the `frostwatch` folder, so each must work from there. It can't judge your writing. Read the README aloud, or ask someone to follow it.

## Concept

A README answers a visitor's questions in the order they come up: what is this, can I run it, what should I see, and is it tested?

The design decision is the part only you can write. Name one choice, one reasonable alternative and what the choice costs:

> Decision: Store notes as one JSON object per line.
> Alternative: A SQLite database with a notes table.
> Trade-off: Adding a note is simple, but every search reads the whole file.

A choice with no cost usually means you haven't found the cost yet. The same three lines help when someone asks about your project in conversation. They'd suit the tool you shipped in The open field, too.

Copy commands and output from the terminal instead of typing them from memory.

## Hints

1. Run the README's command first and see what goes wrong. Then look at `ls`, `python3 frostwatch.py --help` and the files in `data`.
2. Look for choices in `read_lowest`. What does it do with a row it can't read, and what else could it have done? What does it keep for each station, and what does it throw away?
3. Edit with `nano README.md`. For the example, run `python3 frostwatch.py data/december.csv`, then copy that command after `$ ` and paste every line it printed below it. The tests run with `pytest`.

## Root setup

```bash
mkdir -p /opt/outpost/frostwatch/data
cd /opt/outpost/frostwatch
cat > frostwatch.py <<'PY'
"""List the stations that need a frost warning."""
import argparse
import csv
import sys


def read_lowest(path):
    """Return each station's lowest temperature, and how many rows were skipped."""
    lowest = {}
    skipped = 0
    with open(path, newline="") as file:
        for row in csv.DictReader(file):
            try:
                temp = float(row["temp_c"])
            except (TypeError, ValueError):
                skipped += 1
                continue
            station = row["station"]
            lowest[station] = min(temp, lowest.get(station, temp))
    return lowest, skipped


def frosty(lowest, limit):
    """Return the stations at or below limit, in alphabetical order."""
    return sorted(name for name, temp in lowest.items() if temp <= limit)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", help="CSV file with station and temp_c columns")
    parser.add_argument("--limit", type=float, default=0.0, help="warn at or below this many degrees C")
    args = parser.parse_args()
    lowest, skipped = read_lowest(args.file)
    for name in frosty(lowest, args.limit):
        print(f"{name} {lowest[name]:.1f}")
    if skipped:
        print(f"skipped {skipped} unreadable rows", file=sys.stderr)


if __name__ == "__main__":
    main()
PY
cat > test_frostwatch.py <<'PY'
from frostwatch import frosty, read_lowest


def test_limit_is_included():
    assert frosty({"Pier": 0.0, "Mast": 0.1}, 0.0) == ["Pier"]


def test_lowest_reading_wins():
    lowest, skipped = read_lowest("data/december.csv")
    assert lowest["Mast"] == -4.5
    assert skipped == 1
PY
cat > data/december.csv <<'CSV'
station,temp_c
Pier,1.5
Mast,-2.0
Ridge,0.0
Mast,-4.5
Pier,no signal
Hut,3.0
CSV
cat > README.md <<'EOF'
# frostwatch

My awesome frost project!! Built with best practices. I learned a lot making this.

@@ Usage

Just run it:

~~~
python3 main.py december.csv
~~~

It prints all the temperatures, for example `North Mast: -4`.

TODO: tests?
EOF
sed -i 's/^@@/##/' README.md
chmod -R a+rX /opt/outpost
```

## Setup

```bash
cp -r /opt/outpost/frostwatch ~/frostwatch
```

## Checks

```python
PROJECT = "~/frostwatch"
FILES = ["frostwatch.py", "test_frostwatch.py", "data/december.csv"]
unchanged = check("Only the README changed", all(read(f"{PROJECT}/{name}") == read(f"/opt/outpost/frostwatch/{name}") for name in FILES),
                  "The code, tests and data were fine. Put them back, or choose Start over.")
readme = read(PROJECT + "/README.md") or ""
FENCE = re.compile(r"(?ms)^ {0,3}(`{3,}|~{3,})[^\n]*\n(.*?)^ {0,3}\1[ \t]*$")


def sections():
    # Ignore headings inside code blocks by blanking the blocks out first.
    hidden = FENCE.sub(lambda m: re.sub(r"[^\n]", " ", m[0]), readme)
    marks = list(re.finditer(r"(?m)^## +(.+?)[ #]*$", hidden))
    ends = [m.start() for m in marks[1:]] + [len(readme)]
    return {m[1].strip().casefold(): readme[m.end():end] for m, end in zip(marks, ends)}


PARTS = sections()


def part(name):
    return PARTS.get(name.casefold(), "")


def blocks(name):
    return [m[2] for m in FENCE.finditer(part(name))]


def commands_in(name):
    lines = [line.strip() for block in blocks(name) for line in block.splitlines()]
    return [line.removeprefix("$ ") for line in lines if line and not line.startswith("#")]


def tidy(text):
    return [line.rstrip() for line in text.strip().splitlines()]


prose = FENCE.sub("", part("What it does"))
check("What it does", any(len(s.split()) >= 8 for s in re.split(r"[.!?]\s+", prose)),
      "Under ## What it does, write a sentence of at least eight words about what goes in and what comes out.")

# Starting pytest takes many seconds in this machine, and these tests are known
# to work, so a pytest command is recognised here and not run.
USUAL = re.compile(r"(python3 -m )?pytest( (-[qvsx]+|--quiet|--verbose|--tb=\w+|\.|(\./)?test_frostwatch\.py))*")
steps = commands_in("How to run it")
if check("How to run it", 0 < len(steps) <= 4 and any("frostwatch.py" in s for s in steps),
         "Put one to four commands in a code block under ## How to run it. One must run frostwatch.py."):
    for step in steps:
        check("README runs: " + step, lambda: (unchanged and USUAL.fullmatch(step)) or run(step, copy_of(PROJECT), timeout=15).code == 0,
              "Run it from the frostwatch folder and read the error.")

examples = []
for block in blocks("Example"):
    for chunk in re.split(r"(?m)^\$ ", block)[1:]:
        command, _, printed = chunk.partition("\n")
        examples.append((command.strip(), tidy(printed)))
if check("An example", any("frostwatch.py" in command for command, _ in examples),
         "Under ## Example, start a line in the code block with $ and a space, then a command that runs frostwatch.py."):
    for command, printed in examples[:3]:
        done = run(command, copy_of(PROJECT), timeout=15)
        real = [tidy(done.out), tidy(done.out + done.err), tidy(done.err + done.out)]
        check("Example matches: " + command, done.code == 0 and printed in real,
              "Run the command again and paste exactly what it prints, without your shell prompt.")

for label in ("Decision", "Alternative", "Trade-off"):
    found = re.search(r"(?mi)^[ >*_-]*" + label + r"[*_]*:[*_]*(.+)$", part("Design decision"))
    check(label + " is written down", found and len(found[1].split()) >= 5,
          f"Under ## Design decision, start a line with {label}: and follow it with at least five words.")

testing = commands_in("How to run the tests")
check("One command for the tests", len(testing) == 1 and USUAL.fullmatch(testing[0]),
      "Put one command in a code block under ## How to run the tests: pytest, or python3 -m pytest.")
```

## Solution

```bash
cd frostwatch
python3 frostwatch.py data/december.csv
# The unattended equivalent of rewriting the file in nano. sed turns @@ into ##.
cat > README.md <<'EOF'
# frostwatch

@@ What it does

Reads a CSV file of station temperatures and lists the stations that were at or below freezing, with their lowest reading.

@@ How to run it

~~~
python3 frostwatch.py data/december.csv
python3 frostwatch.py data/december.csv --limit -3
~~~

@@ Example

~~~
$ python3 frostwatch.py data/december.csv
Mast -4.5
Ridge 0.0
skipped 1 unreadable rows
~~~

@@ Design decision

Decision: Skip rows that can't be read and report how many.
Alternative: Stop at the first bad row with an error.
Trade-off: One broken sensor can't block a warning, but a mostly broken file still gives a report.

@@ How to run the tests

~~~
pytest
~~~
EOF
sed -i 's/^@@/##/' README.md
```

## Restored

A stranger can now run `frostwatch`, see what you saw and find out why it skips a bad row. When you have twenty minutes, give your own project the same five headings.
