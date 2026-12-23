---
id: share-the-setup
kind: terminal
title: Share the setup
system: Test rig
symbol: instrument
scene: files
skills: testing
---

## Briefing

The fleet's tests all begin the same way. Each one builds a fleet and adds Kite, Wren and Hawk before it checks anything. Last week Hawk's speed changed, and somebody had to correct it in every test. Build that fleet in one place.

## Objective

In `~/workshop/test_fleet.py`:

1. Write a pytest fixture named `fleet` that returns a `Fleet` with the same three drones the tests add now.
2. Change all three tests to take `fleet` as a parameter and use it, instead of building their own. Keep their names, and keep what they check.

When you're done, `Fleet()` should appear only once in the file. Run `pytest`: all three tests should pass.

## Concept

A **fixture** is a function that prepares something for your tests. Mark it with `@pytest.fixture`, and return the thing you prepared:

```python
import pytest


@pytest.fixture
def crate():
    crate = Crate("spares")
    crate.add(12)
    return crate


def test_take_leaves_the_rest(crate):
    crate.take(5)
    assert crate.weight() == 7
```

The test asks for the fixture by using its **name as a parameter**. Nobody calls the test with an argument. When pytest runs it, pytest sees the name `crate`, finds the fixture with that name, runs it, and passes in what it returned.

Don't call the fixture yourself. Inside the test, `crate` is already the crate, so write `crate.take(5)`, not `crate().take(5)`.

By default, pytest runs the fixture again for **every test**. Each test gets a new crate, so one test can't spoil things for the next.

`make_fleet()` in the last mission did a similar job as an ordinary function, and that's fine too. Fixtures are what you'll see in most projects that use pytest. A test can ask for several of them, and pytest has some built in. `tmp_path`, for example, gives a test an empty folder of its own.

If you misspell the name, pytest reports `fixture 'crat' not found` and lists the ones it knows.

## Hints

1. Look at the first lines of each test. Which ones are the same in all three? Those belong in the fixture.
2. Above the tests, write `@pytest.fixture` and then `def fleet():`. Move the shared lines into it, and end with `return fleet`.
3. Each test becomes `def test_dispatch_uses_battery(fleet):`, with the four lines that built the fleet deleted. The lines after them stay as they are.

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
cat > workshop/fleet.py <<'EOF'
# fleet.py: keeps the workshop's drones, and sends them out.


class Fleet:
    def __init__(self):
        self._drones = []

    def add(self, drone):
        if drone in self._drones:
            raise ValueError(f"{drone.name} is already in the fleet")
        self._drones.append(drone)

    def find(self, name):
        for drone in self._drones:
            if drone.name == name:
                return drone
        return None

    def __len__(self):
        return len(self._drones)

    def dispatch(self, distance):
        able = []
        for drone in self._drones:
            if drone.range_km() >= distance * 2:
                able.append(drone)
        if not able:
            return None
        best = max(able)
        best.deliver(distance)
        return best

    def report(self):
        plates = []
        for drone in sorted(self._drones, reverse=True):
            plates.append(str(drone))
        return plates
EOF
cat > workshop/test_fleet.py <<'EOF'
import pytest

from drones import Drone
from fleet import Fleet


def test_dispatch_sends_the_longest_range():
    fleet = Fleet()
    fleet.add(Drone("Kite"))
    fleet.add(Drone("Wren", 50, 30))
    fleet.add(Drone("Hawk", 50))
    assert fleet.dispatch(20).name == "Hawk"


def test_dispatch_uses_battery():
    fleet = Fleet()
    fleet.add(Drone("Kite"))
    fleet.add(Drone("Wren", 50, 30))
    fleet.add(Drone("Hawk", 50))
    fleet.dispatch(20)
    assert fleet.find("Hawk").battery_left() == 42


def test_add_refuses_duplicates():
    fleet = Fleet()
    fleet.add(Drone("Kite"))
    fleet.add(Drone("Wren", 50, 30))
    fleet.add(Drone("Hawk", 50))
    with pytest.raises(ValueError):
        fleet.add(Drone("Kite", 40, 20))
EOF
```

## Checks

```python
PROJECT = "~/workshop"
TESTS = ["test_add_refuses_duplicates", "test_dispatch_sends_the_longest_range", "test_dispatch_uses_battery"]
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


# The second copy has a fleet that picks the wrong drone and accepts duplicates.
fleet_code = read(PROJECT + "/fleet.py") or ""
broken = fleet_code.replace("max(able)", "min(able)").replace("if drone in self._drones:", "if False:")
good, bad = pytest_on(copy_of(PROJECT), copy_of(PROJECT, {"fleet.py": broken})) if is_dir(PROJECT) else ("", "")

expect(
    "pytest passes all three tests",
    lambda: sorted(name for name in outcomes(good, "PASSED") if name in TESTS),
    TESTS,
    "Run pytest in ~/workshop and read the first error.",
)
expect(
    "Every test uses the fleet fixture",
    lambda: sorted(name for name, used in re.findall(r"::(\w+) \(fixtures used: ([^)]*)\)", good) if name in TESTS and "fleet" in used.split(", ")),
    TESTS,
    "Mark fleet with @pytest.fixture, and give each test a parameter named fleet.",
)
expect(
    "The fleet is built in one place",
    lambda: sum(len(re.findall(r"\bFleet\(\)", read(f"{PROJECT}/{name}") or "")) for name in listing(PROJECT) if name in ("test_fleet.py", "conftest.py")),
    1,
    "Delete the lines in each test that build its own fleet.",
)
check("You ran the tests", lambda: ran("pytest") or any("pytest" in args for args in calls("python3")), "Run pytest.")
```

## Hidden checks

```python
expect(
    "All three tests still catch a broken fleet",
    lambda: sorted(name for name in outcomes(bad, "FAILED") if name in TESTS),
    TESTS,
    "Keep each test's own steps and its check, and put the same three drones in the fixture.",
)
```

## Solution

```bash
cd workshop
cat > test_fleet.py <<'EOF'
import pytest

from drones import Drone
from fleet import Fleet


@pytest.fixture
def fleet():
    fleet = Fleet()
    fleet.add(Drone("Kite"))
    fleet.add(Drone("Wren", 50, 30))
    fleet.add(Drone("Hawk", 50))
    return fleet


def test_dispatch_sends_the_longest_range(fleet):
    assert fleet.dispatch(20).name == "Hawk"


def test_dispatch_uses_battery(fleet):
    fleet.dispatch(20)
    assert fleet.find("Hawk").battery_left() == 42


def test_add_refuses_duplicates(fleet):
    with pytest.raises(ValueError):
        fleet.add(Drone("Kite", 40, 20))
EOF
pytest
```

## Restored

Each test is down to the lines that matter. The next time a drone changes, there's one line to correct.
