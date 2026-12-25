---
id: review-terminal-reading-files-mend-the-bad-reading
kind: terminal
title: Mend the bad reading
system: File upkeep
symbol: instrument
scene: files
skills: reading-files
reviewSkill: reading-files
prerequisite: bring-the-line-online
---

## Briefing

The gauge froze once this month and sent `n/a` instead of a number. Now `lowest.py` stops with a `ValueError`. Mara read the gauge by hand that hour, and wrote it down somewhere in the notes.

## Objective

In `~/weather`, one reading in `december.csv` is `n/a`. Find its date and time, then find the reading taken by hand at that same date and time in the files in `~/weather/notes`.

Replace `n/a` with that number, and change nothing else. `python3 lowest.py`, run from `~/weather`, should then print the lowest reading.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. `december.csv` has over 300 lines. Don't read it from the top. Search it for the text that doesn't belong.
2. The line starts with a date and time. Search every file in `notes` for them. Other days have hand readings too, so match the hour as well.
3. `grep n/a december.csv` finds the line, and `grep -r "2026-12-09 15:00" notes` finds the reading, `-11.5`. Change it with `nano december.csv`.

## Setup

```bash
mkdir -p weather/notes
python3 - <<'EOF'
lines = []
for day in range(1, 15):
    for hour in range(24):
        reading = f"{(day * 7 + hour * 5) % 19 / 2 - 9:.1f}"
        if (day, hour) == (9, 15):
            reading = "n/a"
        lines.append(f"2026-12-{day:02d} {hour:02d}:00,{reading}")
open("weather/december.csv", "w").write("\n".join(lines) + "\n")
hand = {
    (3, 9): "gauge iced over, read -8.0 by hand",
    (9, 14): "wind rising, read -10.5 by hand",
    (9, 15): "gauge frozen, read -11.5 by hand",
    (12, 15): "checked the gauge, read -6.5 by hand",
}
for name, days in (("week1.txt", range(1, 8)), ("week2.txt", range(8, 15))):
    notes = []
    for day in days:
        for hour in range(6, 22):
            notes.append(f"2026-12-{day:02d} {hour:02d}:00 " + hand.get((day, hour), "nothing to report"))
    open("weather/notes/" + name, "w").write("\n".join(notes) + "\n")
EOF
cat > weather/lowest.py <<'EOF'
# lowest.py: prints the lowest reading of the month.
readings = []
with open("december.csv") as log:
    for line in log:
        readings.append(float(line.split(",")[1]))
print("Lowest:", min(readings))
EOF
```

## Checks

```python
expected = ""
for day in range(1, 15):
    for hour in range(24):
        reading = "-11.5" if (day, hour) == (9, 15) else f"{(day * 7 + hour * 5) % 19 / 2 - 9:.1f}"
        expected += f"2026-12-{day:02d} {hour:02d}:00,{reading}\n"
lines = (read("~/weather/december.csv") or "").rstrip("\n").split("\n")
wanted = expected.rstrip("\n").split("\n")
check("No reading is n/a", lambda: len(lines) > 1 and not any("n/a" in line for line in lines), "Find the n/a line with grep, and replace n/a.")
check("The reading matches the note for that hour", lambda: wanted[207] in lines, "Search the notes for the same date and the same hour.")
check(
    "Every other line is unchanged",
    lambda: len(lines) == len(wanted) and all(a == b for i, (a, b) in enumerate(zip(lines, wanted)) if i != 207),
    "Change only the n/a reading. Start over to get the file back.",
)
expect("python3 lowest.py", lambda: run("python3 lowest.py", "~/weather").out, "Lowest: -11.5\n", "The program reads december.csv. Fix the reading there.", reveal=False)
```

## Solution

```bash
cd weather
grep n/a december.csv
grep -r "2026-12-09 15:00" notes
# A player makes this change in nano.
sed -i 's|^2026-12-09 15:00,n/a$|2026-12-09 15:00,-11.5|' december.csv
python3 lowest.py
```

## Restored

The month has its real low again: -11.5, read by hand in the wind. The frozen gauge had hidden the coldest hour of December.
