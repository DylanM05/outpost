---
id: context-window-trace
kind: predict
title: Trim chat history to a context budget
system: Token bench
symbol: instrument
scene: console
skills: tokenization-context, reading-code
---

## Briefing

Every language model has a hard context window limit. When a conversation grows too long, the station assistant keeps the **system prompt pinned** and preserves the **most recent contiguous turns** that fit within the token budget, stopping as soon as adding the next older turn would overflow.

## Objective

Trace the context-window trimmer below and predict **every line it prints**.

## Concept

Why `break` instead of `continue` when walking backward through turns?
If you skipped an older long turn just to squeeze in an even older tiny turn, the model would see a broken conversation with missing replies in the middle! Stopping at the first overflow keeps a clean, contiguous recent suffix.

## Hints

1. Reserve four tokens for the system message.
2. Walk backward. After `u3` and `a2`, the total is 12. Which turn would first push it past 16?
3. Put the kept turns back in chronological order before printing.

## Program

```python
system = ("system", 4)
turns = [
    ("u1", 5),
    ("a1", 6),
    ("u2", 4),
    ("a2", 5),
    ("u3", 3),
]
budget = 16

used = system[1]
kept = []
for label, cost in reversed(turns):
    if used + cost > budget:
        break
    kept.append(label)
    used += cost

kept.reverse()
print([system[0]] + kept)
print(used)
```

## Output

```text
['system', 'u2', 'a2', 'u3']
16
```

## Restored

The token bench pins system instructions and trims oldest turns without scrambling conversation chronology.
