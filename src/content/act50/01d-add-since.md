---
id: add-since
kind: terminal
project: weather-post
title: Add a recent-days filter
system: Morning bulletin
symbol: controller
scene: files
skills: modules, testing, lists, streams
assessment: true
---

## Briefing

The gale fix and its test are in place. The valley has the first two days on file and wants just the days since then. Give the crew a way to choose when the bulletin starts.

This is an independent mission. Hints unlock after your second submission.

## Objective

Work in `~/weather-post`. Add an optional `--since YYYY-MM-DD` to the report command.

```bash
python3 -m weatherpost report data/ridge.csv --since 2026-12-03
```

1. Show only 3 and 4 December for that example. Without the option, keep all four days. Keep the daily figures and warnings.
2. Put `since(readings, day)` in `weatherpost/readings.py`. `day` is a `YYYY-MM-DD` string. Return a list of readings from that date onward, including the day itself, in their original order. Use it before summarizing the days.
3. Reject a bad date like `12/03` with exit code 2 and an error about the date.
4. Add a test with a name starting with `test_since_` in a `test_*.py` file beside the existing tests. It must fail if `since` keeps every reading or drops the starting day. Write it as a plain function with no parameters. The checker calls it directly, so pytest fixtures won't work here. All tests must pass.
5. Show how to use `--since` in `README.md`.

## Concept

Dates written as `YYYY-MM-DD` sort in calendar order as strings. The first ten characters of a reading's time give you that date.

The `argparse` module in `cli.py` handles options. For example, `report.add_argument("--limit", type=int)` gives you `args.limit` after parsing. It's `None` when omitted. A function passed as `type` takes one string and returns the value to use. If it raises `ValueError`, the parser prints an error and exits with code 2.

Python's `from datetime import date` gives you `date.fromisoformat(text)`. It reads a date and raises `ValueError` for an invalid one. Calling `.isoformat()` on the result gives back a `YYYY-MM-DD` string.

## Hints

1. In `since`, loop over the readings. Keep each one where `reading.time[:10] >= day`. Test a reading on the starting day.
2. Import `since` beside `load` in `cli.py`. After loading, if `args.since` is present, replace `readings` with the result of your filter.
3. Try `report.add_argument("--since", type=date.fromisoformat)` before `parse_args`. Pass `args.since.isoformat()` to your filter when the option is present.

## Setup

```bash
cd weather-post
# Unattended equivalents of the two nano edits.
cat > test_alerts.py <<'EOF'
from weatherpost.alerts import classify
from weatherpost.summary import DaySummary


def test_gale_uses_kmh():
    day = DaySummary("2026-12-02", 3, 6, 4, max_wind_ms=19.0)
    assert "GALE" in classify(day)
EOF
sed -i 's/day.max_wind_ms >= GALE_KMH/day.max_wind_ms * 3.6 >= GALE_KMH/' weatherpost/alerts.py
```

## Checks

```python
PROJECT = "~/weather-post"
COMMAND = "python3 -m weatherpost report data/ridge.csv"

def report_rows(options):
    report = run(COMMAND + options, cwd=PROJECT, timeout=30)
    if report.code:
        return report.err.strip()
    return [" ".join(line.split()) for line in report.out.splitlines() if re.match(r"\s*\d{4}-", line)]

ridge = [
    "2026-12-01 low 1.0 high 4.0 wind 10.0 m/s",
    "2026-12-02 low 3.0 high 6.0 wind 19.0 m/s GALE",
    "2026-12-03 low -2.5 high 2.0 wind 11.0 m/s FROST",
    "2026-12-04 low 2.0 high 5.0 wind 12.0 m/s",
]
expect("The report starts on 3 December", lambda: report_rows(" --since 2026-12-03"), ridge[2:],
       "Filter before summarizing. Keep the daily figures and the frost warning.")
expect("The usual report keeps all four days", lambda: report_rows(""), ridge,
       "Leave --since off and check the daily figures, gale and frost warnings.")

cases = """
from weatherpost.readings import Reading, since


def test_outpost_since_empty():
    assert since([], "2026-12-01") == []


def test_outpost_since_order():
    later = Reading("KR", "2026-12-04T02:00", 1, 1)
    early = Reading("KR", "2026-12-02T02:00", 2, 2)
    start = Reading("KR", "2026-12-03T01:00", 3, 3)
    assert since([later, early, start], "2026-12-03") == [later, start]
"""
def filter_works():
    found = tests_in(copy_of(PROJECT, {"test_outpost_since.py": cases}))
    return all(found.get(name) == "passed" for name in ("test_outpost_since_empty", "test_outpost_since_order"))

check("since handles an empty list, includes the starting day and keeps order", filter_works,
      "Define since in weatherpost/readings.py. Try a list where the latest reading comes first.")
results = tests_in(PROJECT)
check("A test of the new filter passes", any(name.startswith("test_since_") and value == "passed" for name, value in results.items()),
      "Write a test_since_ function in a test_*.py file directly in ~/weather-post.")
check("The README mentions --since", "--since" in (read(PROJECT + "/README.md") or ""),
      "Add an example to the usage instructions.")
def caught(body):
    # Swap in a broken filter and see whether a passing test_since_ test notices.
    source = read(PROJECT + "/weatherpost/readings.py") or ""
    broken = source + "\n\ndef since(readings, day):\n    return " + body + "\n"
    found = tests_in(copy_of(PROJECT, {"weatherpost/readings.py": broken}))
    return any(name.startswith("test_since_") and value == "passed" and found.get(name, "").startswith("failed")
               for name, value in results.items())

check("Your tests notice a filter that keeps every reading", lambda: caught("list(readings)"),
      "Include a reading from before the starting day, and check that since leaves it out.")
check("Your tests notice a filter that drops the starting day", lambda: caught("[r for r in readings if r.time[:10] > day]"),
      "Include a reading on the starting day itself, and check that since keeps it.")
expect("Every test passes", [name for name, outcome in results.items() if outcome != "passed"], [],
       "Run pytest to see what failed.")
```

## Hidden checks

```python
bad = run(COMMAND + " --since 12/03", cwd=PROJECT, timeout=30)
check("A bad date gives a date error and exit code 2",
      bad.code == 2 and any(word in bad.err.lower() for word in ("date", "yyyy-mm-dd", "12/03")),
      "Use the report parser to reject 12/03 and explain the date format.")

def original_failures():
    folder = copy_of(PROJECT, {
        "test_readings.py": original("weather-post/test_readings.py"),
        "test_summary.py": original("weather-post/test_summary.py"),
    })
    return [name for name, value in tests_in(folder).items() if value != "passed"]

expect("The original tests still pass", original_failures, [], "Keep the log reader and daily summaries working.")
```

## Solution

```bash
cd weather-post
# Unattended equivalents of the nano edits.
cat >> weatherpost/readings.py <<'EOF'


def since(readings, day):
    return [reading for reading in readings if reading.time[:10] >= day]
EOF
sed -i '/^import argparse/a from datetime import date' weatherpost/cli.py
sed -i 's/from .readings import load/from .readings import load, since/' weatherpost/cli.py
sed -i '/args = parser.parse_args/i\    report.add_argument("--since", type=date.fromisoformat)' weatherpost/cli.py
sed -i '/readings, skipped = load/a\    if args.since:\n        readings = since(readings, args.since.isoformat())' weatherpost/cli.py
cat >> test_readings.py <<'EOF'


def test_since_includes_start():
    from weatherpost.readings import since
    before = Reading("KR", "2026-12-02T12:00", 3, 5)
    start = Reading("KR", "2026-12-03T12:00", 1, 7)
    assert since([before, start], "2026-12-03") == [start]
EOF
sed -i '/^    python3 -m weatherpost report/a\    python3 -m weatherpost report data/ridge.csv --since 2026-12-03' README.md
```

## Restored

The valley asks for the days since the last delivery. Two rows come off the printer, just enough to fill the gap in the log.

## Explain

A teammate changes `>=` to `>` in `since`. Which test would catch the change?

Model answer: Only a reading on the cutoff date distinguishes the two comparisons. A reading at noon that day should still be in the result.

1. (correct) Keep a reading from noon on the cutoff date.
2. Exclude a reading from the previous evening.
   Why not: Both comparisons exclude earlier dates.
3. Keep a reading from the next morning.
   Why not: Both comparisons include later dates.
