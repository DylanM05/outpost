---
id: review-terminal-streams-busiest-relay
kind: terminal
title: Find the busiest relay
system: Pipeline upkeep
symbol: controller
scene: files
skills: streams
reviewSkill: streams
prerequisite: join-the-pipeline
---

## Briefing

The listening post wrote down the callsign of every relay it heard overnight, one per line, in `~/logs/heard.log`. Several hundred lines, and the crew wants to know which relay is carrying the most traffic.

## Objective

Find which relay appears most often in `~/logs/heard.log`, and report its callsign. Count the repeats with `uniq -c`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. One command collapses repeated neighboring lines into one line with a count. It only sees neighbors, so the lines must be grouped first.
2. Sort the file, then count the repeats. Sorting the counts puts the biggest at one end.
3. `sort logs/heard.log | uniq -c | sort`. The last line has the most.

## Setup

```bash
mkdir -p logs
python3 - <<'EOF'
counts = {1: 41, 2: 52, 3: 38, 4: 57, 5: 55, 6: 49}
heard = [f"KR-RELAY-{relay}" for relay, n in counts.items() for _ in range(n)]
order = sorted(range(len(heard)), key=lambda i: (i * 97) % len(heard))
open("logs/heard.log", "w").write("\n".join(heard[i] for i in order) + "\n")
EOF
```

## Report

Which relay was heard most often?

```text
KR-RELAY-4
```

## Checks

```python
expect(
    "You reported the busiest relay",
    answer().upper(),
    "KR-RELAY-4",
    "Group the lines, count them, and compare the counts.",
    reveal=False,
)
check(
    "You counted with uniq -c",
    lambda: any("-c" in args.split() for args in calls("uniq")),
    "Count repeats with uniq -c after sorting.",
)
```

## Solution

```bash
sort logs/heard.log | uniq -c | sort
```

## Restored

`KR-RELAY-4`, 57 times overnight, only two ahead of relay 5. The crew moves some traffic off it before the next storm.
