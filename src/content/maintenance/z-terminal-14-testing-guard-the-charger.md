---
id: review-terminal-testing-guard-the-charger
kind: terminal
title: Guard the charger
system: Test upkeep
symbol: instrument
scene: files
skills: testing
reviewSkill: testing
prerequisite: follow-the-failing-test
---

## Briefing

Last winter a charger bug pushed a drone battery past full, and nobody noticed for a week. `charge` in `~/charger/charger.py` is correct now, but nothing would catch it if someone broke it again.

## Objective

Add a test named `test_charge_stops_at_full` to `~/charger/test_charger.py`. It should pass with the current code and fail if `charge` ever lets a battery go past `FULL`. Run the tests when you're done.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A good test picks inputs where the right answer and the bug's answer differ: a battery near full, charged for longer than it needs.
2. Write a function whose name starts with `test_`, call `charge`, and `assert` the result equals `FULL`.
3. Append `def test_charge_stops_at_full():` with `assert charge(80, 30) == FULL` to `test_charger.py`, then run `pytest`.

## Setup

```bash
mkdir charger
cat > charger/charger.py <<'EOF'
FULL = 90


def charge(battery, minutes):
    # One minute of battery per minute on the charger, and never past FULL.
    return min(battery + minutes, FULL)
EOF
cat > charger/test_charger.py <<'EOF'
from charger import FULL, charge


def test_charge_adds_minutes():
    assert charge(20, 15) == 35
EOF
```

## Checks

```python
ORIGINAL_CODE = "FULL = 90\n\n\ndef charge(battery, minutes):\n    # One minute of battery per minute on the charger, and never past FULL.\n    return min(battery + minutes, FULL)\n"
results = tests_in("~/charger")
expect("test_charge_stops_at_full passes", lambda: results.get("test_charge_stops_at_full"), "passed", "Add the test to test_charger.py. It should pass on the current code.")
expect("Every test passes", lambda: [name for name, result in results.items() if result != "passed"], [], "Run pytest and fix any failures in your test.")
check("charger.py is unchanged", lambda: read("~/charger/charger.py") == ORIGINAL_CODE, "Only add a test. Start over to get charger.py back.")
check(
    "Your test catches an overfilling charger",
    lambda: tests_in(mutant("~/charger", "charger.py", "min(battery + minutes, FULL)", "battery + minutes")).get("test_charge_stops_at_full", "").startswith("failed"),
    "Charge a battery for longer than it needs, so a charger with no cap gives a different answer.",
)
check("You ran the tests", lambda: ran("pytest") or any("pytest" in args for args in calls("python3")), "Run pytest.")
```

## Solution

```bash
cd charger
cat >> test_charger.py <<'EOF'


def test_charge_stops_at_full():
    assert charge(80, 30) == FULL
EOF
pytest
```

## Restored

The charger has a guard now. If anyone breaks the cap again, `pytest` says so before a battery does.
