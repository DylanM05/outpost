---
id: file-the-repair-note
kind: terminal
title: File the repair note
system: Filing shelf
symbol: equipment
scene: files
skills: filesystem
---

## Briefing

The crew who checked `KR-RELAY-4`'s antenna mount left in a hurry. They saved the day's log in your home folder, where nobody will look for it, and spelled the name of their repair note wrong. A search for `antenna` in the file names would miss it.

## Objective

1. Move `~/2026-11-16.log` into the folder `~/logs/daily`, keeping its name.
2. Rename `~/repairs/antena-note.txt` to `~/repairs/antenna-note.txt`.

Don't change what's inside either file.

## Concept

`mv` is short for **move**. Give it a file and a folder, and the file goes into the folder with the same name:

```bash
mv beacon.log logs/
```

The same command **renames** a file. Give it the old name and a new one:

```bash
mv beacon.log beacon-north.log
```

The difference is whether the second path is a folder that exists. If it is, the file moves inside it. If it isn't, `mv` uses it as the new name.

A `/` at the end of a folder's name is a useful habit. If you mistype the folder, `mv beacon.log lgos/` stops with an error. Without the `/`, `mv` would rename your file to `lgos`.

`mv` prints nothing when it works, so run `ls` to see the result. It also replaces a file that already has the new name, without asking. Add `-i` and it asks first:

```bash
mv -i beacon.log beacon-north.log
```

## Hints

1. Run `ls`, `ls logs/daily` and `ls repairs` first, to see where everything is now.
2. Both jobs use `mv`, then the file as it is now, then where it should end up. For the rename, write the folder in both paths.
3. From your home folder, run `mv 2026-11-16.log logs/daily/`, then `mv repairs/antena-note.txt repairs/antenna-note.txt`.

## Setup

```bash
mkdir -p logs/daily repairs
printf '06:00 KR-RELAY-4 heartbeat ok\n12:00 KR-RELAY-4 heartbeat ok\n' > logs/daily/2026-11-15.log
printf '06:00 KR-RELAY-4 heartbeat ok\n11:30 crew on the KR-RELAY-4 mast: mount checked\n' > 2026-11-16.log
printf 'KR-RELAY-4: the new antenna mount is loose. Order a spare.\n' > repairs/antena-note.txt
printf 'Panel swept, battery at 81%%.\n' > repairs/panel-note.txt
```

## Checks

```python
expect(
    "~/logs/daily has both days",
    lambda: listing("~/logs/daily"),
    ["2026-11-15.log", "2026-11-16.log"],
    "Move 2026-11-16.log into logs/daily with mv.",
)
check("The log is no longer in your home folder", lambda: not exists("~/2026-11-16.log"), "Use mv, which doesn't leave a copy behind.")
expect(
    "~/repairs has the note under its new name",
    lambda: listing("~/repairs"),
    ["antenna-note.txt", "panel-note.txt"],
    "Rename antena-note.txt to antenna-note.txt, in the same folder.",
)
check(
    "Both files still say what they said",
    lambda: "mount checked" in (read("~/logs/daily/2026-11-16.log") or "")
    and read("~/repairs/antenna-note.txt") == "KR-RELAY-4: the new antenna mount is loose. Order a spare.\n",
    "Move the original files rather than making new ones. Start over to get them back.",
)
```

## Solution

```bash
ls
mv 2026-11-16.log logs/daily/
mv repairs/antena-note.txt repairs/antenna-note.txt
ls repairs
```

## Restored

The log sits with the other days, and the repair note turns up when someone looks for `antenna`. The spare mount goes on the next order.
