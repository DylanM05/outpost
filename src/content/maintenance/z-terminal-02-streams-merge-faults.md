---
id: review-terminal-streams-merge-faults
kind: terminal
title: Merge the fault lists
system: Pipeline upkeep
symbol: controller
scene: files
skills: streams
reviewSkill: streams
prerequisite: join-the-pipeline
---

## Briefing

The east and west relays keep separate logs, and their operators don't agree on capital letters: `FAULT`, `Fault`, `fault`. The repair crew wants one list of every fault from both sides, in the order they happened.

## Objective

Write every fault line from `~/logs/east.log` and `~/logs/west.log` into `~/reports/faults.txt`, earliest first. Each line should appear exactly as it is in the log, with no file names added. Build the list with a pipeline that uses `sort`.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Every line starts with its time, so sorting the lines puts them in time order.
2. Given two files, `grep` puts each file's name in front of its matches. Join the files with `cat` first and pipe them in instead. One `grep` option ignores case.
3. `cat logs/east.log logs/west.log | grep -i fault | sort > reports/faults.txt`.

## Setup

```bash
mkdir -p logs reports
cat > logs/east.log <<'EOF'
06:05 east heartbeat
06:40 east FAULT antenna cable
07:15 east heartbeat
09:20 east Fault: heater relay
11:02 east heartbeat
13:45 east fault - battery low
EOF
cat > logs/west.log <<'EOF'
05:50 west heartbeat
07:02 west fault: mast lamp
08:30 west heartbeat
10:11 west FAULT solar charger
12:00 west heartbeat
14:25 west Fault on uplink
EOF
```

## Checks

```python
expect(
    "reports/faults.txt lists every fault from both logs, earliest first",
    lambda: read("~/reports/faults.txt"),
    "06:40 east FAULT antenna cable\n07:02 west fault: mast lamp\n09:20 east Fault: heater relay\n10:11 west FAULT solar charger\n13:45 east fault - battery low\n14:25 west Fault on uplink\n",
    "Match fault in any capitals, from both files, then sort. Leave out file names.",
)
```

## Hidden checks

```python
check(
    "You built the list with a pipeline",
    lambda: any("|" in line and "sort" in line for line in history()),
)
```

## Solution

```bash
cat logs/east.log logs/west.log | grep -i fault | sort > reports/faults.txt
cat reports/faults.txt
```

## Restored

Six faults in one list, in the order they struck. The crew works down it from the top.
