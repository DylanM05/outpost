---
id: weigh-a-second-review
title: Weigh a second review
system: Diff bench
symbol: equipment
scene: tests
skills: agent-review, agent-verification
---

## Briefing

Tomas asked a second agent to review the first one's work. It came back with nine findings, all in the same confident tone. Two are real. If the crew fixes all nine, the code will be worse than before.

## Objective

Write `weigh(findings, code, brief)`. It sorts a reviewer's findings by evidence.

- `findings` is a list of dictionaries. `"claim"` is the reviewer's sentence. `"input"` is an input that's supposed to go wrong, or `None` if the reviewer gave none.
- `code` is the function under review. It takes one input.
- `brief` is a dictionary from inputs to the right results, taken from the job's brief.

Put each claim in one list, in the order given:

1. `"ask"` if there's no input, or if the brief doesn't say what that input should give.
2. `"fix"` if the code gives a different result from the brief, or raises an exception.
3. `"drop"` if the code already gives the result in the brief.

Return a dictionary with the keys `"fix"`, `"ask"` and `"drop"`.

## Concept

A second agent makes a useful reviewer when it starts fresh. The one that wrote the code has its own reasoning in front of it and tends to agree with itself. A new session sees only the diff and the brief. Using a different model can help too, since two copies of the same one may share a blind spot.

Tell it what to look for: "Compare this diff with `brief.md`. Report only what makes the result wrong, with the file, the line and an input that shows it. Skip style." Without that last part you'll get style notes, because a reviewer asked for problems finds some.

Its findings are claims, just like the first agent's. Run the input. The brief decides who's right, and neither agent does. When the brief says nothing, you've found a decision someone has to make.

A clean review isn't proof either. It's one more check beside the tests and your own reading. Whoever merges the change still answers for it.

## Hints

1. Which findings can you settle without running anything?
2. Handle `"ask"` first: `finding["input"] is None or finding["input"] not in brief`. An input of `0` is a real input, so don't test whether it's truthy.
3. Put the call in `try`: `right = code(finding["input"]) == brief[finding["input"]]`. In `except Exception`, set `right = False`.

## Starter: guided

```diff
-        if finding["input"] is None or finding["input"] not in brief:
+        # What about an input the brief never mentions?
+        if finding["input"] is None:
```

## Starter: standard

```python
def weigh(findings, code, brief):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def grade(kg):
    if kg > 2000:
        return "climb"
    return "haul" if kg >= 500 else "scrap"

BRIEF = {2000: "climb", 1999: "haul", 500: "haul", 499: "scrap"}

def note(claim, value=None):
    return {"claim": claim, "input": value}

expect("one real fault and one false alarm",
       lambda: get("weigh")([note("2000 kg should climb", 2000), note("500 kg should be scrap", 500)], grade, BRIEF),
       {"fix": ["2000 kg should climb"], "ask": [], "drop": ["500 kg should be scrap"]})
expect("no input to try", lambda: get("weigh")([note("the names could be clearer")], grade, BRIEF),
       {"fix": [], "ask": ["the names could be clearer"], "drop": []})

def _undecided():
    try:
        return get("weigh")([note("a negative load should be an error", -5)], grade, BRIEF)
    except KeyError:
        return "KeyError"

expect("the brief doesn't say", _undecided, {"fix": [], "ask": ["a negative load should be an error"], "drop": []},
       "Nobody has decided this yet. Look the input up in the brief before you judge the code.")
```

## Hidden checks

```python
def picky(value):
    return {0: "none", 1: "one"}[value]

expect("an exception is a fault when the brief gives a result", lambda: get("weigh")([note("two crashes", 2)], picky, {2: "two"}),
       {"fix": ["two crashes"], "ask": [], "drop": []}, "The brief promises a result here and the code raises an exception.")
expect("any kind of exception counts", lambda: get("weigh")([note("words crash", "ten")], int, {"ten": 10}),
       {"fix": ["words crash"], "ask": [], "drop": []}, "Code can fail in many ways. Catch Exception.")
expect("the list goes on after a crash", lambda: get("weigh")([note("two crashes", 2), note("one is wrong", 1)], picky, {2: "two", 1: "one"}),
       {"fix": ["two crashes"], "ask": [], "drop": ["one is wrong"]}, "One crash settles one finding. Keep going with the rest.")
expect("a crash the brief says nothing about", lambda: get("weigh")([note("three crashes", 3)], picky, {0: "none"}),
       {"fix": [], "ask": ["three crashes"], "drop": []}, "Look the input up in the brief before you run the code.")
expect("0 is an input", lambda: get("weigh")([note("zero is wrong", 0)], picky, {0: "none"}), {"fix": [], "ask": [], "drop": ["zero is wrong"]},
       "Compare with None. 0 is a real input.")
expect("findings keep their order", lambda: get("weigh")([note("b", 1999), note("a", 500), note("d"), note("c", 7)], grade, BRIEF),
       {"fix": [], "ask": ["d", "c"], "drop": ["b", "a"]})
expect("no findings", lambda: get("weigh")([], grade, BRIEF), {"fix": [], "ask": [], "drop": []})
```

## Solution

```python
def weigh(findings, code, brief):
    sorted_out = {"fix": [], "ask": [], "drop": []}
    for finding in findings:
        if finding["input"] is None or finding["input"] not in brief:
            sorted_out["ask"].append(finding["claim"])
            continue
        try:
            right = code(finding["input"]) == brief[finding["input"]]
        except Exception:
            right = False
        sorted_out["drop" if right else "fix"].append(finding["claim"])
    return sorted_out
```

## Restored

Two faults go back to the first agent, each with an input that shows it. Three questions go to Ines, and four findings go in the bin.
