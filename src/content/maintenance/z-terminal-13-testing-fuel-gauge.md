---
id: review-terminal-testing-fuel-gauge
kind: terminal
title: Fix the fuel gauge
system: Test upkeep
symbol: instrument
scene: files
skills: testing
reviewSkill: testing
prerequisite: follow-the-failing-test
---

## Briefing

The generator's fuel gauge told the night crew they had "2.5 hours" left. The crew plans in whole hours, and the tests in `~/generator` say the gauge should too.

## Objective

Run the tests in `~/generator`, and fix `fuel.py` so every test passes. Don't change the tests.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Run `pytest` in `~/generator` and read the failing test's name and `assert` line.
2. The test expects a whole number, and `hours_left` returns a decimal. Python has a division that drops the remainder.
3. In `fuel.py`, change `litres / burn_rate` to `litres // burn_rate`.

## Setup

```bash
mkdir generator
cat > generator/fuel.py <<'EOF'
def hours_left(litres, burn_rate):
    # Whole hours of fuel left. A burn rate of 0 means the generator is off.
    if burn_rate == 0:
        return None
    return litres / burn_rate
EOF
cat > generator/test_fuel.py <<'EOF'
from fuel import hours_left


def test_exact_hours():
    assert hours_left(12, 3) == 4


def test_part_hours_round_down():
    assert hours_left(10, 4) == 2


def test_off_generator():
    assert hours_left(10, 0) is None
EOF
```

## Checks

```python
ORIGINAL_TESTS = 'from fuel import hours_left\n\n\ndef test_exact_hours():\n    assert hours_left(12, 3) == 4\n\n\ndef test_part_hours_round_down():\n    assert hours_left(10, 4) == 2\n\n\ndef test_off_generator():\n    assert hours_left(10, 0) is None\n'
results = tests_in("~/generator")
check("The tests ran", lambda: "test_part_hours_round_down" in results, "Keep test_fuel.py in ~/generator.")
expect(
    "Every test passes",
    lambda: [name for name, result in results.items() if result != "passed"],
    [],
    "Read the failing test, then fix fuel.py.",
)
check("The tests are unchanged", lambda: read("~/generator/test_fuel.py") == ORIGINAL_TESTS, "Fix fuel.py, not the tests. Start over to get the tests back.")
check("You ran the tests", lambda: ran("pytest") or any("pytest" in args for args in calls("python3")), "Run pytest.")
```

## Hidden checks

```python
expect(
    "Seven litres at two an hour is three whole hours",
    lambda: tests_in(copy_of("~/generator", {"test_hidden.py": "from fuel import hours_left\n\n\ndef test_hidden_odd():\n    assert hours_left(7, 2) == 3\n"})).get("test_hidden_odd"),
    "passed",
)
```

## Solution

```bash
cd generator
pytest
sed -i 's#litres / burn_rate#litres // burn_rate#' fuel.py
pytest
```

## Restored

The gauge reads 2 hours now, which is what the generator actually has. The crew refuels before the last hour instead of halfway through it.
