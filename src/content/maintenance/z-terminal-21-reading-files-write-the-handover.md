---
id: review-terminal-reading-files-write-the-handover
kind: terminal
title: Write the handover sheet
system: File upkeep
symbol: instrument
scene: files
skills: reading-files
reviewSkill: reading-files
prerequisite: bring-the-line-online
---

## Briefing

The next watch has two minutes to read before the day crew leaves. They need the end of the mast log and every error in it, not all 400 lines.

## Objective

Make a file `~/watch/handover.txt` from `~/watch/mast.log`. It should hold, in this order:

1. the last 3 lines of the log
2. every line of the log that contains the word `error`, in any mix of capital and small letters, in the order they appear in the log

Add nothing else. Don't change the log.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Two commands each print one of the parts. Get both right on the screen before you save anything.
2. `tail` takes the number of lines with `-n`, and `grep` ignores capitals with `-i`.
3. Send the first part to the file with `>` and add the second with `>>`: `tail -n 3 mast.log > handover.txt`, then `grep -i error mast.log >> handover.txt`.

## Setup

```bash
mkdir watch
python3 - <<'EOF'
errors = {57: "ERROR lamp circuit open", 188: "Error reading the wind gauge", 301: "radio error, retrying"}
lines = [f"{i // 60:02d}:{i % 60:02d} {errors.get(i, 'mast steady')}" for i in range(400)]
open("watch/mast.log", "w").write("\n".join(lines) + "\n")
EOF
```

## Checks

```python
errors = {57: "ERROR lamp circuit open", 188: "Error reading the wind gauge", 301: "radio error, retrying"}
log = [f"{i // 60:02d}:{i % 60:02d} {errors.get(i, 'mast steady')}" for i in range(400)]
sheet = (read("~/watch/handover.txt") or "").splitlines()
expect("It starts with the last 3 lines", lambda: sheet[:3], log[-3:], "tail -n 3 prints the last three lines.")
expect("Then every error, in order", lambda: sheet[3:], [log[57], log[188], log[301]], "Add the errors after the first part with >>. Capitals vary, so search with -i.")
check("The log is unchanged", lambda: (read("~/watch/mast.log") or "").splitlines() == log, "Write to handover.txt, not mast.log. Start over to get the log back.")
```

## Solution

```bash
cd watch
tail -n 3 mast.log > handover.txt
grep -i error mast.log >> handover.txt
cat handover.txt
```

## Restored

Six lines on one sheet. The next watch reads it before the kettle boils, and goes straight to the lamp circuit.
