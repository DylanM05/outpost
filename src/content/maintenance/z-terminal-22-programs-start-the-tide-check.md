---
id: review-terminal-programs-start-the-tide-check
kind: terminal
title: Start the tide check
system: Program upkeep
symbol: controller
scene: files
skills: programs
reviewSkill: programs
prerequisite: install-logscan
---

## Briefing

Somebody typed the tide check into a new file and went off shift. It should run on its own, but it won't start.

## Objective

Make `~/tide/tide-check` run as a program: typing `./tide-check` inside `~/tide` should print this line.

```text
tide check: 2.4 m, falling
```

It is a Python program. Fix whatever stops it from starting, and leave its `print` line as it is.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Try to run it, and read the error. There is more than one thing wrong, so expect a different error next time.
2. Look at its permissions with `ls -l tide`. Then read its first line one letter at a time.
3. `chmod +x tide/tide-check` makes it executable. Its first line should be `#!/usr/bin/env python3`.

## Setup

```bash
mkdir tide
cat > tide/tide-check <<'EOF'
#!/usr/bin/env pyton3
print("tide check: 2.4 m, falling")
EOF
chmod 644 tide/tide-check
```

## Checks

```python
check("tide-check is executable", lambda: "x" in (mode("~/tide/tide-check") or "")[:3], "Give it execute permission with chmod +x.")
expect("./tide-check runs on its own", lambda: run("./tide-check", "~/tide").out, "tide check: 2.4 m, falling\n", "Read the first line letter by letter. It names the program that runs the file.")
check(
    "The print line is unchanged",
    lambda: 'print("tide check: 2.4 m, falling")' in (read("~/tide/tide-check") or "").splitlines(),
    "Only the first line needs an edit. Start over to get the file back.",
)
```

## Solution

```bash
cd tide
chmod +x tide-check
./tide-check
# A player fixes the first line in nano.
sed -i '1s/pyton3/python3/' tide-check
./tide-check
```

## Restored

`tide check: 2.4 m, falling`. The boat crew has an hour before the channel gets too shallow.
