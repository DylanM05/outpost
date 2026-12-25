---
id: review-terminal-reading-files-find-the-cold-start
kind: terminal
title: Find the cold start
system: File upkeep
symbol: instrument
scene: files
skills: reading-files
reviewSkill: reading-files
prerequisite: bring-the-line-online
---

## Briefing

The generator has stood in the snow all night, and it has to be started cold. The steps are in one of the manuals in `~/manuals`, but nobody remembers which, or how the heading was typed.

## Objective

Search the manuals in `~/manuals` for the section headed "cold start", which may be typed in any mix of capital and small letters. Read that section, and report the order it gives for opening the valves.

Another section gives a valve order for a different kind of start, so check the heading above the one you report.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Search every manual at once, and don't rely on the capital letters.
2. `grep -r -i "cold start" manuals` lists the matches with their file names. A line that only mentions the section isn't its heading.
3. Open `manuals/generator.txt` in `less`, search with `/COLD START`, and read down to the valve order.

## Setup

```bash
mkdir -p manuals
python3 - <<'EOF'
manuals = {
    "generator": ["SAFETY", "FUEL", "WARM START", "OIL", "COLD START", "STORAGE"],
    "heater": ["SAFETY", "FUEL", "LIGHTING", "CLEANING"],
    "pump": ["SAFETY", "PRIMING", "DRAINING", "STORAGE"],
    "winch": ["SAFETY", "BRAKE", "CABLE", "STORAGE"],
}
special = {
    ("generator", "WARM START"): ["The engine must be warm to the touch.", "Open the valves in this order: 2-3-1."],
    ("generator", "COLD START"): ["Wait ten minutes after filling the tank.", "Open the valves in this order: 3-1-2."],
    ("pump", "PRIMING"): ["After a cold start of the generator, wait for steady power."],
}
for name, sections in manuals.items():
    lines = [f"{name.upper()} MANUAL", ""]
    for number, title in enumerate(sections, 1):
        lines += [f"{number}. {title}", ""]
        for note in range(1, 9):
            lines += [f"Section {number}, note {note}: see the outpost handbook.", ""]
            if note == 4:
                lines += special.get((name, title), []) + [""]
    open(f"manuals/{name}.txt", "w").write("\n".join(lines))
EOF
```

## Report

In what order does the manual say to open the valves for a cold start?

```text
3-1-2
```

## Checks

```python
expect(
    "The valve order for a cold start",
    lambda: answer().replace(" ", "").rstrip("."),
    "3-1-2",
    "Find the heading with grep -r -i, then read the whole section under it in less.",
    reveal=False,
)
```

## Solution

```bash
grep -r -i "cold start" manuals
# In the terminal, less waits for keys. Sent to another program, it prints the file.
less manuals/generator.txt | grep -A 14 "COLD START"
```

## Restored

Valve three, valve one, valve two. The generator coughs twice and settles, and the lights come up.
