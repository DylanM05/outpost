---
id: review-terminal-streams-count-drops
kind: terminal
title: Count the week's dropouts
system: Pipeline upkeep
symbol: controller
scene: files
skills: streams
reviewSkill: streams
prerequisite: join-the-pipeline
---

## Briefing

The valley crew wants one number for the weekly report: how often the relays dropped off the line this week. Each day has its own log in `~/logs/daily`.

## Objective

Count the lines containing `DROP` across every log in `~/logs/daily`, and save only that number in `~/reports/drops.txt`. Do the counting by piping `grep` into `wc`. Ignore the old logs in `~/logs/archive`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. A wildcard such as `logs/daily/*.log` names every daily log at once.
2. Pipe the matching lines into a command that counts lines, then send its output to a file with `>`.
3. `mkdir -p reports`, then `grep DROP logs/daily/*.log | wc -l > reports/drops.txt`.

## Setup

```bash
mkdir -p logs/daily logs/archive reports
python3 - <<'EOF'
for day in range(1, 6):
    lines = []
    for i in range(60):
        relay = f"KR-RELAY-{1 + (i * day) % 6}"
        event = "DROP" if (i * 7 + day) % 11 == 0 else "OK"
        lines.append(f"{6 + i // 6:02d}:{i % 6 * 10:02d} {relay} {event}")
    open(f"logs/daily/2026-12-0{day}.log", "w").write("\n".join(lines) + "\n")
open("logs/archive/2026-11-30.log", "w").write("23:50 KR-RELAY-2 DROP\n23:55 KR-RELAY-2 DROP\n")
EOF
```

## Checks

```python
expect(
    "reports/drops.txt holds the week's DROP count",
    lambda: (read("~/reports/drops.txt") or "").strip(),
    "28",
    "Count matching lines across all of logs/daily, and save just the number.",
    reveal=False,
)
check(
    "You counted with a pipe",
    lambda: any("|" in line and "grep" in line and "wc" in line for line in history()),
    "Connect grep to wc with | in one command.",
)
```

## Solution

```bash
mkdir -p reports
grep DROP logs/daily/*.log | wc -l > reports/drops.txt
cat reports/drops.txt
```

## Restored

Twenty-eight dropouts in five days. The number goes at the top of the weekly report, and the crew books a mast inspection.
