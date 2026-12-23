---
id: one-test-many-cases
kind: terminal
title: One test, many cases
system: Test rig
symbol: instrument
scene: files
skills: testing
---

## Briefing

The planners trust `range_km()` with every flight, and the workshop has one test for it, with one drone. A mistake that happens to give the right answer for Kite would slip through. More cases would catch it, but nobody wants to copy the same test four times.

## Objective

In `~/workshop/test_drones.py`, replace `test_range` with one parametrized test named `test_range_km` that checks these four cases:

| Speed | Battery | Range |
|---|---|---|
| 40 | 90 | 60 |
| 50 | 30 | 25 |
| 30 | 45 | 22.5 |
| 60 | 0 | 0 |

pytest should count each case as a test of its own. Run `pytest`: they should all pass.

## Concept

When several tests differ only in their values, write the test once and give pytest a list of cases:

```python
import pytest


@pytest.mark.parametrize("weight, taken, left", [
    (12, 5, 7),
    (12, 12, 0),
    (30, 1, 29),
])
def test_take(weight, taken, left):
    crate = Crate("spares", weight)
    crate.take(taken)
    assert crate.weight() == left
```

`@pytest.mark.parametrize` takes two things. The first is one string with the parameter names, separated by commas. The second is a list with a tuple for each case. pytest runs the test once for each tuple and passes its values in, in the same order.

The names in the string must match the test's parameters.

You could put a `for` loop inside one test instead. But the first case that failed would end the test, and you'd never see the others. With `parametrize`, every case runs, and the summary shows exactly which ones failed:

```text
FAILED test_crates.py::test_take[12-12-0]
```

The values are in the square brackets. `pytest -v` lists every case, including the ones that pass.

Choose cases that could go wrong in different ways: an ordinary one, one with a fraction, and one at the edge, such as an empty battery. Ten cases that all test the same thing add little.

## Hints

1. Look at the table's three columns. Those are the three values that change from case to case, so the test needs three parameters.
2. Put `@pytest.mark.parametrize("speed, battery, expected", [...])` above `def test_range_km(speed, battery, expected):`, with one tuple for each row. The file needs `import pytest` too.
3. The rows are `(40, 90, 60)`, `(50, 30, 25)`, `(30, 45, 22.5)` and `(60, 0, 0)`. The test's one line is `assert Drone("Test", speed, battery).range_km() == expected`.

## Setup

```bash
mkdir workshop
cat > workshop/drones.py <<'EOF'
# drones.py: the workshop's drone classes.


class Drone:
    MAX_BATTERY = 90

    def __init__(self, name, speed=40, battery=MAX_BATTERY):
        self.name = name
        self.speed = speed
        self._battery = battery

    def battery_left(self):
        return self._battery

    def charge(self, minutes):
        self._battery = min(self._battery + minutes, Drone.MAX_BATTERY)

    def fly(self, minutes):
        if minutes > self._battery:
            raise ValueError("not enough battery")
        self._battery = self._battery - minutes

    def range_km(self):
        return self._battery * self.speed / 60

    def deliver(self, distance):
        # A round trip, using the battery in proportion to the range it needs.
        # round() gives the nearest whole number of minutes.
        if self.range_km() == 0 or distance * 2 > self.range_km():
            return False
        self.fly(round(self._battery * distance * 2 / self.range_km()))
        return True

    def __str__(self):
        return f"{self.name} ({self.speed} km/h, {self._battery} min)"

    def __eq__(self, other):
        return self.name == other.name

    def __lt__(self, other):
        return self.range_km() < other.range_km()


class CargoDrone(Drone):
    def __init__(self, name, speed=30, max_load=5):
        super().__init__(name, speed)
        self.max_load = max_load
        self.load = 0

    def can_lift(self, kg):
        return kg <= self.max_load

    def load_up(self, kg):
        if not self.can_lift(kg):
            raise ValueError("too heavy")
        self.load = kg

    def range_km(self):
        return super().range_km() * (1 - self.load / 10)


class SurveyDrone(Drone):
    def __init__(self, name, speed=40):
        super().__init__(name, speed)
        self.photos = []

    def photograph(self, area):
        self.fly(2)
        self.photos.append(area)
EOF
cat > workshop/test_drones.py <<'EOF'
from drones import Drone


def test_new_drone_is_full():
    assert Drone("Kite").battery_left() == 90


def test_range():
    assert Drone("Kite").range_km() == 60
EOF
```

## Checks

```python
PROJECT = "~/workshop"
# Runs real pytest on each folder, in one process: importing pytest is the slow part.
RUNNER = """
import sys
import pytest

sys.dont_write_bytecode = True
for folder in sys.argv[1:]:
    print("@@", flush=True)
    before = set(sys.modules)
    pytest.main(["-q", "-rA", "--setup-show", "--assert=plain", "-p", "no:cacheprovider", "-p", "no:doctest",
                 "-p", "no:junitxml", "-p", "no:pastebin", "--rootdir", folder, folder])
    for name in set(sys.modules) - before:
        if (getattr(sys.modules[name], "__file__", None) or "").startswith(folder + "/"):
            del sys.modules[name]
    if folder in sys.path:
        sys.path.remove(folder)
"""


def pytest_on(*folders):
    done = run("PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 python3 - " + " ".join(folders), "/tmp", input=RUNNER, timeout=26)
    if done.code == 124:
        check("pytest finished in time", False, "The relay was too slow this time. Close other busy programs or tabs, then try again.")
    parts = done.out.split("@@\n")[1:]
    return parts + [done.err] * (len(folders) - len(parts))


def outcomes(report, word):
    return re.findall(r"^" + word + r" \S*?::(\w+)", report, re.M)


# The second copy ignores a drone's speed, and says an empty battery can fly 1 km.
code = read(PROJECT + "/drones.py") or ""
broken = code.replace("return self._battery * self.speed / 60", "return self._battery * 40 / 60 or 1", 1)
good, bad = pytest_on(copy_of(PROJECT), copy_of(PROJECT, {"drones.py": broken})) if is_dir(PROJECT) else ("", "")

expect(
    "pytest runs test_range_km as four separate cases, and all pass",
    lambda: (outcomes(good, "PASSED").count("test_range_km"), len(outcomes(good, "FAILED") + outcomes(good, "ERROR"))),
    "four passed and none failed",
    "Give parametrize a list of four tuples, one for each row. Run pytest -v to see each case.",
    accept=lambda counts: counts == (4, 0),
)
check(
    "test_range is gone, and test_new_drone_is_full is still there",
    lambda: "test_range" not in outcomes(good, "PASSED") and "test_new_drone_is_full" in outcomes(good, "PASSED"),
    "Replace only test_range.",
)
check("You ran the tests", lambda: ran("pytest") or any("pytest" in args for args in calls("python3")), "Run pytest.")
```

## Hidden checks

```python
expect(
    "The three cases that aren't Kite catch a broken range_km",
    lambda: outcomes(bad, "FAILED").count("test_range_km"),
    3,
    "Use the four rows from the table, and pass both the speed and the battery to Drone.",
)
```

## Solution

```bash
cd workshop
cat > test_drones.py <<'EOF'
import pytest

from drones import Drone


def test_new_drone_is_full():
    assert Drone("Kite").battery_left() == 90


@pytest.mark.parametrize("speed, battery, expected", [
    (40, 90, 60),
    (50, 30, 25),
    (30, 45, 22.5),
    (60, 0, 0),
])
def test_range_km(speed, battery, expected):
    assert Drone("Test", speed, battery).range_km() == expected
EOF
pytest -v
```

## Restored

Four cases, one test. The next time someone touches `range_km()`, pytest will say exactly which kind of drone it got wrong.
