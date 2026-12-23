---
id: review-terminal-modules-one-wind-rule
kind: terminal
title: Keep one wind rule
system: Module upkeep
symbol: equipment
scene: files
skills: modules
reviewSkill: modules
prerequisite: a-folder-of-parts
---

## Briefing

The morning and evening reports in `~/weather` each have their own copy of the wind rule. The crew changed the rule in `morning.py` and forgot the other one, so the evening report has been wrong all week.

## Objective

In `~/weather`, put the rule from `morning.py` in one place:

1. Make a module `chill.py` with the function `feels_like(temp, wind)`, exactly as `morning.py` works it out now.
2. Make `morning.py` and `evening.py` both import it, with no copy of the function left in either.
3. Running `python3 chill.py` prints `Check: 8.5`, the result of `feels_like(10, 10)`. Importing `chill` prints nothing.

The two reports should then print:

```text
Morning: -7.0
Evening: -12.0
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Run both reports and compare the two functions. Only the one in `morning.py` is right.
2. Move the function into `chill.py`, delete it from both reports, and start each report with an import.
3. Both reports need `from chill import feels_like`. In `chill.py`, put `print("Check:", feels_like(10, 10))` under `if __name__ == "__main__":`.

## Setup

```bash
mkdir weather
cat > weather/morning.py <<'EOF'
# morning.py: how cold the morning feels.


def feels_like(temp, wind):
    # Every 10 km/h of wind takes off 1.5 degrees.
    return temp - wind / 10 * 1.5


print("Morning:", feels_like(-4, 20))
EOF
cat > weather/evening.py <<'EOF'
# evening.py: how cold the evening feels.


def feels_like(temp, wind):
    # Every 10 km/h of wind takes off 1 degree.
    return temp - wind / 10


print("Evening:", feels_like(-6, 40))
EOF
```

## Checks

```python
WEATHER = "~/weather"
expect("python3 morning.py", lambda: run("python3 morning.py", WEATHER).out, "Morning: -7.0\n", "Import feels_like from chill, and keep the report line.")
expect("python3 evening.py", lambda: run("python3 evening.py", WEATHER).out, "Evening: -12.0\n", "Use the rule from morning.py, imported from chill.")
expect("python3 chill.py", lambda: run("python3 chill.py", WEATHER).out, "Check: 8.5\n", "Print the check line when chill.py is run as a program.")
quiet = run("python3 -c 'import chill'", WEATHER)
expect("Importing chill prints nothing", (quiet.code, quiet.out), (0, ""), 'Put the check line under if __name__ == "__main__":.')
check(
    "Neither report has its own copy",
    lambda: all("def feels_like" not in (read(f"{WEATHER}/{name}") or "def feels_like") for name in ("morning.py", "evening.py")),
    "Delete the function from morning.py and evening.py.",
)
```

## Hidden checks

```python
changed_rule = copy_of(WEATHER, {"chill.py": "def feels_like(temp, wind):\n    return 99\n"})
expect(
    "Both reports follow a change to chill.py",
    lambda: [run(f"python3 {name}", changed_rule).out for name in ("morning.py", "evening.py")],
    ["Morning: 99\n", "Evening: 99\n"],
    "Each report should call feels_like from chill, not work out the answer itself.",
)
```

## Solution

```bash
cd weather
python3 morning.py
python3 evening.py
# Players write these in nano.
cat > chill.py <<'EOF'
def feels_like(temp, wind):
    # Every 10 km/h of wind takes off 1.5 degrees.
    return temp - wind / 10 * 1.5


if __name__ == "__main__":
    print("Check:", feels_like(10, 10))
EOF
cat > morning.py <<'EOF'
from chill import feels_like

print("Morning:", feels_like(-4, 20))
EOF
cat > evening.py <<'EOF'
from chill import feels_like

print("Evening:", feels_like(-6, 40))
EOF
python3 chill.py
python3 morning.py
python3 evening.py
```

## Restored

Both reports use the same rule. The next time it changes, it changes once.
