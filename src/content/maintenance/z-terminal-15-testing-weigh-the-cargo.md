---
id: review-terminal-testing-weigh-the-cargo
kind: terminal
title: Weigh the cargo
system: Test upkeep
symbol: instrument
scene: files
skills: testing
reviewSkill: testing
prerequisite: follow-the-failing-test
---

## Briefing

The cargo scales in `~/scales` have one failing test, and the quartermaster wants it sorted out before the supply flight. The comment on `cargo_load` in `scales.py` is the crew's agreed rule for weighing a load.

## Objective

Run the tests in `~/scales`. Work out whether the code or the test is wrong, according to that rule, fix the one that's wrong, and get every test passing.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Work out by hand what the rule says the failing test's call should return.
2. If the code already gives what the rule says, the test's expected value is the mistake.
3. Three 12 kg crates plus the 5 kg pallet is 41 kg. Change `== 36` to `== 41` in `test_scales.py`.

## Setup

```bash
mkdir scales
cat > scales/scales.py <<'EOF'
def cargo_load(crates, crate_kg=12):
    # Total load in kg: every crate weighs crate_kg, and the pallet adds 5 kg.
    return crates * crate_kg + 5
EOF
cat > scales/test_scales.py <<'EOF'
from scales import cargo_load


def test_empty_pallet():
    assert cargo_load(0) == 5


def test_three_crates():
    assert cargo_load(3) == 36


def test_light_crates():
    assert cargo_load(2, crate_kg=4) == 13
EOF
```

## Checks

```python
ORIGINAL_CODE = "def cargo_load(crates, crate_kg=12):\n    # Total load in kg: every crate weighs crate_kg, and the pallet adds 5 kg.\n    return crates * crate_kg + 5\n"
results = tests_in("~/scales")
expect(
    "All three tests are there and pass",
    lambda: {name: results.get(name) for name in ("test_empty_pallet", "test_three_crates", "test_light_crates")},
    {"test_empty_pallet": "passed", "test_three_crates": "passed", "test_light_crates": "passed"},
    "Check each test against the rule in scales.py. Keep all three tests.",
)
check("scales.py is unchanged", lambda: read("~/scales/scales.py") == ORIGINAL_CODE, "The code follows the rule. Start over to get scales.py back.")
check(
    "test_three_crates still checks the pallet weight",
    lambda: tests_in(mutant("~/scales", "scales.py", "crates * crate_kg + 5", "crates * crate_kg")).get("test_three_crates", "").startswith("failed"),
    "Fix the expected value. Don't weaken the test until it checks nothing.",
)
```

## Solution

```bash
cd scales
pytest
sed -i 's/cargo_load(3) == 36/cargo_load(3) == 41/' test_scales.py
pytest
```

## Restored

The scales were right and the test had forgotten the pallet. Fixing the test, not the code, keeps the supply flight's weight honest.
