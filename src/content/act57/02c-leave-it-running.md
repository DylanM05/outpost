---
id: leave-it-running
title: Leave it running
system: Permission gate
symbol: controller
scene: tests
skills: agent-workflow, loops
---

## Briefing

Last night an agent met the same error forty times. It tried the same repair forty times, and in the morning there was a bill and no fix. Mara wants something that calls time while everyone's asleep.

## Objective

Write `watch(turns, max_turns, max_cost)`. `turns` is the list of turns the agent takes, in order. Each turn is a dictionary:

- `"cost"`: what the turn cost, in whole cents.
- `"passed"`: `True` if the job's check passed after it.
- `"error"`: the check's error message, or `None` if it passed.

Go through the turns one at a time. After each one, stop for the first reason that applies:

1. `"done"` if the check passed.
2. `"stuck"` if this turn and the two before it ended with the same error.
3. `"budget"` if the total cost so far is `max_cost` or more.
4. `"turns"` if the agent has taken `max_turns` turns.

Return the reason and the number of turns taken, such as `("done", 3)`. If the list ends first, the agent gave up by itself: return `"gave up"` and the number of turns.

## Concept

Agents can work for hours without you, on your machine or in the cloud. While you watch, a wrong turn costs a minute. Overnight, nobody notices. Ask five things before you leave:

1. **Does it know what done looks like?** A failing test it has to turn green, or a written specification.
2. **Can it check its own work?** A command it can run, not a feeling that it looks finished.
3. **What can it touch?** Its own branch and folder, and nothing it couldn't undo.
4. **What stops it?** A limit on turns, time or money. Many tools have a setting for this.
5. **Who looks at the result?** It should end as a branch or a pull request, with a person deciding on the merge.

Set the limits in the tool or the script around the agent. "Stop after ten tries" in a brief is a request.

Stay for the first few minutes, because most bad runs go wrong early. Try a new kind of job while you're there before you leave one overnight. And if you're coming back to ten finished branches, remember that you still have to read them.

## Hints

1. Keep two things as you go: the total cost, and the errors so far.
2. `for number, turn in enumerate(turns, 1):` counts from 1. Test the four reasons in the order of the Objective.
3. With all errors in a list, the agent is stuck when `len(errors) >= 3 and errors[-1] == errors[-2] == errors[-3]`.

## Starter: guided

```diff
-        if len(errors) >= 3 and errors[-1] == errors[-2] == errors[-3]:
+        # Were these errors one after the other?
+        if errors.count(turn["error"]) >= 3:
```

## Starter: standard

```python
def watch(turns, max_turns, max_cost):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
def turn(error=None, cost=10):
    return {"cost": cost, "passed": error is None, "error": error}

expect("the check passes on turn 3", lambda: get("watch")([turn("A"), turn("B"), turn()], 10, 500), ("done", 3))
expect("the same error three times in a row", lambda: get("watch")([turn("B")] + [turn("A")] * 9, 20, 500), ("stuck", 4))
expect("the same error now and then", lambda: get("watch")([turn("A"), turn("B"), turn("A"), turn("B"), turn("A"), turn()], 20, 500), ("done", 6),
       "The error keeps changing, so the agent is still moving. Compare only the last three.")
expect("the money runs out", lambda: get("watch")([turn("A", 200), turn("B", 200), turn("C", 200), turn()], 10, 600), ("budget", 3))
```

## Hidden checks

```python
expect("one dear turn jumps past the budget", lambda: get("watch")([turn("A", 60), turn("B", 60), turn()], 10, 100), ("budget", 2),
       "The total can go past max_cost without ever being equal to it.")
expect("the turns run out", lambda: get("watch")([turn(str(n)) for n in range(9)], 5, 500), ("turns", 5))
expect("passing on the last turn counts as done", lambda: get("watch")([turn("A"), turn(cost=490)], 2, 500), ("done", 2), "Test for a pass before the limits.")
expect("stuck comes before the limits", lambda: get("watch")([turn("A", 100)] * 3, 3, 300), ("stuck", 3))
expect("the budget comes before the turns", lambda: get("watch")([turn("A", 100), turn("B", 100)], 2, 200), ("budget", 2))
expect("the agent gives up", lambda: get("watch")([turn("A"), turn("B")], 10, 500), ("gave up", 2))
expect("no turns at all", lambda: get("watch")([], 10, 500), ("gave up", 0))
```

## Solution

```python
def watch(turns, max_turns, max_cost):
    spent = 0
    errors = []
    for number, turn in enumerate(turns, 1):
        spent += turn["cost"]
        errors.append(turn["error"])
        if turn["passed"]:
            return ("done", number)
        if len(errors) >= 3 and errors[-1] == errors[-2] == errors[-3]:
            return ("stuck", number)
        if spent >= max_cost:
            return ("budget", number)
        if number == max_turns:
            return ("turns", number)
    return ("gave up", len(turns))
```

## Restored

The next stuck run ends after three tries. Mara reads one short note at breakfast, and the bill is thirty cents.
