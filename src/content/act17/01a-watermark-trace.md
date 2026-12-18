---
id: watermark-trace
kind: predict
title: Track watermarks and late events in a stream
system: Window desk
symbol: instrument
scene: console
skills: stream-processing, reading-code
---

## Briefing

Sensors sometimes lose signal and upload readings 20 seconds late. Stream engines track a **watermark** (`max_seen_event_ts - allowed_lateness`): once the watermark crosses a window's end, that window closes and any event older than the watermark is dropped as too late.

## Objective

Trace the event-time watermark loop below and predict **every line it prints**.

## Concept

The watermark only moves forward. With lateness 5, the first event at 10 moves it from 0 to 5. The next event at 12 moves it to 7. Check each incoming timestamp against the current watermark before advancing it.

## Hints

1. Keep a column for the watermark before each event.
2. What does the strict comparison do when an event lands exactly on the watermark?

## Program

```python
events = [(10, "a"), (12, "b"), (6, "c"), (20, "d"), (15, "e")]
lateness = 5
watermark = 0
accepted = []
dropped = []

for ts, label in events:
    if ts < watermark:
        dropped.append(label)
        continue
    accepted.append(label)
    watermark = max(watermark, ts - lateness)

print(accepted)
print(dropped)
print(watermark)
```

## Output

```text
['a', 'b', 'd', 'e']
['c']
15
```

## Restored

You can trace monotonic event-time watermarks and tell exactly which late readings make the cutoff.
