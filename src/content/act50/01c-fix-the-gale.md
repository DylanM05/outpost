---
id: fix-the-gale
kind: terminal
project: weather-post
title: Fix the gale
system: Weather post
symbol: instrument
scene: files
skills: debugging, testing, modules
---

## Briefing

The duty log points to `classify`. The crew's rule is simple. At 62 km/h or more, mark the day `GALE`. Follow the wind reading for 2 December to find out why the warning went missing and leave a test that would have caught it.

## Objective

Work in `~/weather-post`.

1. Create `test_alerts.py` in this folder, alongside `test_summary.py`. Write a `test_` function that fails on the original project and passes after your fix. Write it as a plain function with no parameters. The checker calls it directly, so pytest fixtures won't work here.
2. Repair the gale decision in `classify`. The ridge report should show `GALE` only on 2 December. Keep the frost rule and keep all wind readings, summaries and printed speeds in m/s.
3. Run `pytest`. Every test must pass, including the original ones.

## Concept

A **regression test** gives a fixed bug a way to ring the alarm if it comes back. Write the test first. Run it and check that it fails for the reason you expect. Then repair the code and run all the tests again.

Trace one speed from the file to the decision. The ends of names such as `max_wind_ms` tell you which units a number uses. One metre each second adds up to 3,600 metres in an hour, or 3.6 kilometres. When you compare two speeds, put them in the same units first.

## Hints

1. Read `weatherpost/alerts.py` alongside `weatherpost/summary.py`. Are the two sides of the gale comparison measured the same way?
2. In `nano test_alerts.py`, import `DaySummary` from `weatherpost.summary` and `classify` from `weatherpost.alerts`. Inside `def test_gale():`, try `day = DaySummary("2026-12-02", 3, 6, 4, 19.0)` and `assert "GALE" in classify(day)`.
3. At the comparison in `weatherpost/alerts.py`, multiply `day.max_wind_ms` by `3.6`. That turns 19.0 m/s into 68.4 km/h.

## Checks

```python
PROJECT = "~/weather-post"
report = run("python3 -m weatherpost report data/ridge.csv", cwd=PROJECT, timeout=30)
expect("Only 2 December has a gale",
       [line[:10] for line in report.out.splitlines() if "GALE" in line] if not report.code else report.err.strip(), ["2026-12-02"],
       "Run the report and check the units on both sides of the comparison.")

results = tests_in(PROJECT)
expect("Every test passes", [name for name, outcome in results.items() if outcome != "passed"], [],
       "Run pytest to see what failed.")
source = read(PROJECT + "/test_alerts.py") or ""
names = re.findall(r"^def\s+(test_\w+)\s*\(", source, re.M)
check("A new test in test_alerts.py", names,
      "Put test_alerts.py in ~/weather-post itself, not in a subfolder. Start the function name with test_.")

def catches_gale():
    # Keep any constants the test imports. Load the old classifier in its
    # own module so it uses the original threshold, even if the player changed it.
    alerts = read(PROJECT + "/weatherpost/alerts.py") or ""
    buggy = copy_of(PROJECT, {
        "weatherpost/alerts.py": alerts + "\nfrom ._original_alerts import classify\n",
        "weatherpost/_original_alerts.py": original("weather-post/weatherpost/alerts.py"),
        "weatherpost/summary.py": original("weather-post/weatherpost/summary.py"),
    })
    old = tests_in(buggy)
    for name in names:
        outcome = old.get(name, "")
        if results.get(name) == "passed" and outcome.startswith("failed:") and not outcome.startswith(
            ("failed: ImportError", "failed: ModuleNotFoundError")
        ):
            return True
    return False

check("The test catches the original bug", catches_gale,
      "Your test should run and fail when the original gale rule is back. Try the peak wind on 2 December.")
```

## Hidden checks

```python
boundary = """
from weatherpost.alerts import classify
from weatherpost.summary import DaySummary


def test_outpost_wind():
    assert "GALE" not in classify(DaySummary("2026-12-01", 2, 6, 4, 17.2))
    assert "GALE" in classify(DaySummary("2026-12-02", 2, 6, 4, 17.3))


def test_outpost_frost():
    assert classify(DaySummary("2026-12-03", -1, 3, 1, 0.0)) == ["FROST"]
"""
def original_failures():
    folder = copy_of(PROJECT, {
        "test_readings.py": original("weather-post/test_readings.py"),
        "test_summary.py": original("weather-post/test_summary.py"),
        "test_outpost_gale.py": boundary,
    })
    return [name for name, outcome in tests_in(folder).items() if outcome != "passed"]

expect("The original tests, gale threshold and frost rule hold", original_failures, [],
       "Keep wind in m/s. At 17.2 m/s there's no gale, at 17.3 there is. A calm freezing day gets just FROST.")
```

## Solution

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

## Restored

The crew pins the corrected bulletin beside the shed repairs. The next time someone changes the warning rules, the tests will replay that windy day.
