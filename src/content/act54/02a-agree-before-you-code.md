---
id: agree-before-you-code
title: Agree before you code
system: Interview table
symbol: controller
scene: tests
skills: interviewing, testing
---

## Briefing

"Tell me when the next ferry leaves," says the interviewer, and waits. You could start typing. Instead you ask five questions, and the answers turn a vague request into a clear one. Turn them into tests before you build on the function.

## Objective

`next_ferry(times, now)` takes a list of departure times and the time now, all in whole minutes after midnight. The same ferries leave every day. It returns the departure time of the next ferry. These are your questions and the answers you got:

| You asked | The answer |
| --- | --- |
| A ferry leaves at exactly `now`. Can I still catch it? | Yes. Return it. |
| Are the times in order? | Not always. |
| What if the last ferry has gone? | Return tomorrow's first one, the earliest time in the list. |
| Can the list be empty? | Yes. Return `None`. |
| May the function change the list it's given? | No. |

Write `assert` tests that pin down all five answers. **Run** tries your tests on the working code and on one broken version. **Submit** tries four more. Give `next_ferry` a list each time.

## Concept

An example settles more than a sentence. "The next ferry" could be misheard. `next_ferry([540, 600], 540)` giving `540` can't.

When a task is short on detail, try this before you code:

1. Say the request back in your own words.
2. Ask about the edges: empty input, equal values, order, running out.
3. If nobody can answer, choose, and say what you chose.
4. Write two or three examples with their results, and agree on them.

This takes a few minutes, and you can check the finished code against the same examples.

Ask about AI tools as well. Some interviews forbid them, some allow them and some hand you an agent and watch how you use it. If you're not told, ask before you start. When an agent is allowed, the same four steps are your brief, and people notice whether you check what it gives you. You'll still be asked to explain every line.

## Setup

```text
python-tests
```

## Subject

```python
def next_ferry(times, now):
    if not times:
        return None
    later = [time for time in times if time >= now]
    if later:
        return min(later)
    return min(times)
```

## Hints

1. Take the table one row at a time. What is the smallest list that would show that answer going wrong?
2. To test order, put a later ferry before an earlier one, with both still to come. For the last row, keep the list in a variable so you can look at it after the call.
3. For the last row, use an unsorted list: `times = [600, 540]`, then `next_ferry(times, 500)`, then `assert times == [600, 540]`.

## Starter: guided

```python
assert next_ferry([540, 600], 550) == 600
# That ferry is still to come. What about one that leaves right now?
```

## Starter: standard

```python
# One test for each answer in the table.
```

## Starter: challenge

```python
```

## Checks

```python
caught(1, "time >= now", "time > now", "Version 1 misses a ferry that leaves right now.")
```

## Hidden checks

```python
caught(2, "return min(later)", "return later[0]", "Version 2 assumes the times are already in order.")
caught(3, "return min(times)", "return None", "Version 3 gives up when today's last ferry has gone.")
caught(4, "return None", "return 0", "Version 4 is wrong about an empty list. A ferry at 0 would leave at midnight.")
caught(5, "    if not times:\n", "    if isinstance(times, list):\n        times.sort()\n    if not times:\n", "Version 5 returns the right answer but reorders the caller's list.")
```

## Solution

```python
assert next_ferry([540, 600], 540) == 540
assert next_ferry([600, 540], 500) == 540
assert next_ferry([540, 600], 700) == 540
assert next_ferry([], 500) is None

times = [600, 540]
next_ferry(times, 500)
assert times == [600, 540]
```

## Restored

Five answers became five tests, and each broken version trips over one of them. The interviewer reads down the list and has nothing left to correct.

## Explain

Nobody can tell you whether a ferry leaving right now should count, and you have to start. What's the most useful thing to do?

Model answer: Choose the behaviour that seems most sensible, say it's an assumption and give an example. The work can continue, and anyone who disagrees can see exactly what to change.

1. Pick one quietly and mention it only if someone notices.
   Why not: A hidden assumption looks like a bug to anyone who expected the other answer.
2. (correct) Choose one, say it's an assumption and show an example of it.
3. Write both versions so the reader can choose.
   Why not: Two versions double the code to check and still leave the question open.
