---
id: review-terminal-modules-pack-the-pump-parts
kind: terminal
title: Pack the pump parts
system: Module upkeep
symbol: equipment
scene: files
skills: modules
reviewSkill: modules
prerequisite: a-folder-of-parts
---

## Briefing

`~/station` is filling up with loose files. The two modules the pump program uses should travel together in a folder of their own.

## Objective

In `~/station`:

1. Make a folder `gear`, and move `tanks.py` and `pumps.py` into it. Don't leave copies behind.
2. Fix the imports, so that `python3 start.py`, run from `~/station`, prints:

```text
north: pump 36 liters
```

Leave `start.py` where it is.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Move the files first, then run `python3 start.py` and let each error point to the next import.
2. `start.py` isn't the only file with an import. `pumps.py` uses `tanks`, which is in the package now too.
3. `mkdir gear`, then `mv tanks.py pumps.py gear`. Use `from gear.pumps import plan` in `start.py`, and `from gear.tanks import LEVELS` in `gear/pumps.py`.

## Setup

```bash
mkdir station
cat > station/tanks.py <<'EOF'
# tanks.py: how full each tank is, in liters.
LEVELS = {"north": 64, "south": 91}
EOF
cat > station/pumps.py <<'EOF'
# pumps.py: works out how much each tank still needs.
from tanks import LEVELS


def plan(name):
    return f"{name}: pump {100 - LEVELS[name]} liters"
EOF
cat > station/start.py <<'EOF'
from pumps import plan

print(plan("north"))
EOF
```

## Checks

```python
STATION = "~/station"
expect("python3 start.py", lambda: run("python3 start.py", STATION).out, "north: pump 36 liters\n", "Fix the import in start.py, then the one in gear/pumps.py.")
check(
    "Both modules are in gear",
    lambda: is_file(STATION + "/gear/tanks.py") and is_file(STATION + "/gear/pumps.py"),
    "Move tanks.py and pumps.py into ~/station/gear.",
)
check(
    "No copies are left behind",
    lambda: not exists(STATION + "/tanks.py") and not exists(STATION + "/pumps.py"),
    "Move the files instead of copying them.",
)
expect(
    "gear works as a package",
    lambda: run("python3 -c 'from gear.pumps import plan; print(plan(\"south\"))'", STATION).out,
    "south: pump 9 liters\n",
    "Import tanks through the package inside pumps.py: from gear.tanks import LEVELS.",
)
```

## Solution

```bash
cd station
mkdir gear
mv tanks.py pumps.py gear
touch gear/__init__.py
python3 start.py
# A player changes the imports in nano.
sed -i 's/from pumps import/from gear.pumps import/' start.py
sed -i 's/from tanks import/from gear.tanks import/' gear/pumps.py
python3 start.py
```

## Restored

The pump program starts from one short file, and its parts sit together in `gear`. The next station can copy the folder whole.
