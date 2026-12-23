---
id: screen-the-radio-log
title: The radio log
system: Screening room
symbol: equipment
scene: work
skills: interviewing, complexity
---

## Briefing

The next three problems come without a lesson. Nothing here says which idea to use, because choosing one is the exercise. Read the problem, try a small example by hand and say your plan aloud before you type.

After a storm the radio crew goes back through the log. Which calls never got a reply?

## Objective

Write `unanswered(entries)`. Each entry is text such as `"KR-7 > KR-2: ice on the mast"`: the caller, a `>`, the station being called, a colon and the message.

- A call is **answered** when any later entry goes the other way, from the called station to the caller. One reply answers every earlier call from that caller to that station.
- Ignore upper and lower case in callsigns, and any spaces around them. A callsign never contains `>` or `:`, but a message can.

Return the unanswered entries, exactly as they were written, in log order. Don't change the list.

```python
unanswered([
    "KR-7 > KR-2: ice on the mast",
    "KR-7 > KR-9: are you there?",
    "kr-2 > KR-7: copied",
])
# ["KR-7 > KR-9: are you there?", "kr-2 > KR-7: copied"]
```

One test has 2,000 entries. It counts every line your code runs, plus every time it compares or looks up a callsign, and allows 150,000 in total.

## Concept

A way to begin when nobody has named the technique:

1. Solve a small example by hand, and notice what you had to look back for.
2. Write down the simplest method that works, and estimate its work for the largest input.
3. If that's too slow, look for work it repeats. What could you remember so you'd never search for it again?

A slow, correct answer that you can explain is a good place to start. Say that it's slow, then improve it.

## Hints

1. For one call, what exactly are you searching the rest of the log for? How many times would you search the same entries for 2,000 calls?
2. You only need to know whether a reply comes later. What could you write down on one trip through the log that would answer that for every call?
3. Store the last position of each `(caller, called)` pair in a dictionary. A call at position `i` from `a` to `b` is answered when the last position of `(b, a)` is greater than `i`.

## Starter: guided

```diff
-    return caller.strip().upper(), called.strip().upper()
+    # Do "kr-2" and "KR-2" name the same station?
+    return caller.strip(), called.strip()
```

## Starter: standard

```python
def unanswered(entries):
    pass
```

## Starter: challenge

```python
```

## Checks

```python
import sys as _sys

_work = [0, 0]


def _count():
    # Stop hopeless attempts early, so they fail on the budget and not the clock.
    _work[0] += 1
    if _work[1] and _work[0] > _work[1] * 3:
        raise RuntimeError("far over budget")


class _Call(str):
    """Text that counts every equality test and every lookup it takes part in."""

    def __eq__(self, other):
        _count()
        return str.__eq__(self, other)

    def __ne__(self, other):
        _count()
        return str.__ne__(self, other)

    def __hash__(self):
        _count()
        return str.__hash__(self)


def _keep(name):
    # Cleaned or split text keeps counting.
    plain = getattr(str, name)

    def method(self, *args, **kwargs):
        found = plain(self, *args, **kwargs)
        if isinstance(found, str):
            return _Call(found)
        return type(found)(_Call(part) for part in found)

    return method


for _name in ("split", "rsplit", "partition", "rpartition", "strip", "lstrip", "rstrip", "upper", "lower",
              "casefold", "title", "capitalize", "swapcase", "replace", "removesuffix", "removeprefix", "__getitem__"):
    setattr(_Call, _name, _keep(_name))


def _trace(frame, event, arg):
    if frame.f_code.co_filename != "main.py":
        return None
    if event == "line":
        _count()
    return _trace


def _budget(label, entries, expected, budget):
    calls = [_Call(entry) for entry in entries]
    fn = get("unanswered")
    before = _sys.gettrace()
    _work[:] = [0, budget]
    _sys.settrace(_trace)
    try:
        outcome = safe(lambda: fn(calls))
    finally:
        _sys.settrace(before)
    done = _work[0]
    _work[1] = 0
    if done <= budget and (outcome.error is not None or [str(e) for e in outcome.value or []] != expected):
        expect(label, lambda: fn(list(entries)), expected)
        return
    emit("work", label=label, size=len(calls), looks=done, budget=budget, unit="steps", passed=done <= budget, error=None)
    check(label, lambda: done <= budget, f"It took {done:,} steps or more. The budget is {budget:,}. Which entries does your code go over again?")


expect("The example", lambda: get("unanswered")(["KR-7 > KR-2: ice on the mast", "KR-7 > KR-9: are you there?", "kr-2 > KR-7: copied"]),
       ["KR-7 > KR-9: are you there?", "kr-2 > KR-7: copied"])
expect("One reply answers two earlier calls", lambda: get("unanswered")(["A > B: one", "A > B: two", "B > A: got both"]), ["B > A: got both"])
expect("No entries", lambda: get("unanswered")([]), [])
_long = [f"KR-{i} > Base: checking in" for i in range(1000)] + [f"Base > KR-{i}: copied" for i in range(0, 1000, 2)] + [f"KR-{i} > Mast: hello" for i in range(500)]
_budget("2,000 entries", _long, [e for i, e in enumerate(_long) if i >= 1000 or i % 2], 150_000)
```

## Hidden checks

```python
expect("Symbols in a message aren't callsigns", lambda: get("unanswered")(["A > B: B > A: is that you?", "C > A: time: now"]),
       ["A > B: B > A: is that you?", "C > A: time: now"])
expect("Spaces and capitals in callsigns", lambda: get("unanswered")([" north gate>Hut : hi", "HUT  >  North Gate: hi"]), ["HUT  >  North Gate: hi"])
expect("A reply to someone else doesn't count", lambda: get("unanswered")(["A > B: hi", "B > C: hi", "C > A: hi"]), ["A > B: hi", "B > C: hi", "C > A: hi"])
expect("The same entry twice stays twice", lambda: get("unanswered")(["A > B: hi", "A > B: hi"]), ["A > B: hi", "A > B: hi"])
expect("A long exchange", lambda: get("unanswered")(["A > B: 1", "B > A: 2", "A > B: 3", "B > A: 4", "A > B: 5"]), ["A > B: 5"])


def _unchanged():
    log = ["A > B: 1", "B > A: 2", "A > C: 3"]
    get("unanswered")(log)
    return log


expect("The log is left as it was", _unchanged, ["A > B: 1", "B > A: 2", "A > C: 3"])
```

## Solution

```python
def stations(entry):
    header = entry.split(":", 1)[0]
    caller, called = header.split(">")
    return caller.strip().upper(), called.strip().upper()


def unanswered(entries):
    last_sent = {}
    for position, entry in enumerate(entries):
        last_sent[stations(entry)] = position
    result = []
    for position, entry in enumerate(entries):
        caller, called = stations(entry)
        if last_sent.get((called, caller), -1) < position:
            result.append(entry)
    return result
```

## Restored

The crew has a short list of stations to call back, and it's ready before the kettle boils. You found what to remember without being told.
