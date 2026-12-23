---
id: clear-the-scratch-files
kind: terminal
title: Clear the scratch files
system: Filing shelf
symbol: equipment
scene: files
skills: filesystem
---

## Briefing

An old scanning tool left three scratch files in the relay's log folder, all ending in `.tmp`. They're useless now. The real scan results sit right beside them, under very similar names.

## Objective

In `~/logs`, delete the three files whose names end in `.tmp`. Keep every other file.

## Concept

`rm` is short for **remove**. It deletes the files you name:

```bash
rm old-notes.txt
```

The terminal has no trash can. `rm` doesn't ask, and there's no undo, so look before you delete.

You can use the wildcard `*` with `rm`, as you did with `grep`. Run `ls` with the pattern first. It shows exactly which files match:

```bash
ls *.bak
rm *.bak
```

If the list has a file you want to keep, change the pattern before you run `rm`.

Two mistakes to watch for:

- **A pattern that's too wide.** `rm report*` deletes everything that starts with `report`, including `report-final.txt`.
- **A stray space.** `rm * .bak` means "every file here, and a file called `.bak`". That would delete the lot.

`rm -i` asks about each file before it deletes it. Type `y` to delete, or `n` to keep it.

`rm` refuses to delete a folder. `rm -r` deletes a folder and everything in it, so check the name twice before you use it. You don't need it here.

## Hints

1. Go to the folder with `cd logs`, and run `ls` to see which names are alike.
2. All three scratch files end the same way. Which pattern matches those endings and nothing else? Try it with `ls` first.
3. Run `ls *.tmp`. If it shows only the three scratch files, run `rm *.tmp`.

## Setup

```bash
mkdir -p logs
printf 'partial scan\n' | tee logs/scan-1.tmp logs/scan-2.tmp logs/scan-3.tmp > /dev/null
printf 'KR-RELAY-4 antenna: 3 faults\n' > logs/scan-final.log
printf 'Scan again after the mount is replaced.\n' > logs/scan-notes.txt
printf '06:00 KR-RELAY-1 relay started\n' > logs/relay.log
```

## Checks

```python
KEPT = {
    "relay.log": "06:00 KR-RELAY-1 relay started\n",
    "scan-final.log": "KR-RELAY-4 antenna: 3 faults\n",
    "scan-notes.txt": "Scan again after the mount is replaced.\n",
}
check(
    "The three .tmp files are gone",
    lambda: is_dir("~/logs") and not any(name.endswith(".tmp") for name in listing("~/logs")),
    "Delete them with rm, and check with ls.",
)
check(
    "Every other file is still there, unchanged",
    lambda: all(read("~/logs/" + name) == text for name, text in KEPT.items()),
    "Only the .tmp files should go. Start over to get the others back, and try the pattern with ls first.",
)
```

## Solution

```bash
cd logs
ls *.tmp
rm *.tmp
ls
```

## Restored

The scratch files are gone, and the scan results are still there. Next time someone lists the folder, everything in it means something.
