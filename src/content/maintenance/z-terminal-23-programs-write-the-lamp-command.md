---
id: review-terminal-programs-write-the-lamp-command
kind: terminal
title: Write the lamp command
system: Program upkeep
symbol: controller
scene: files
skills: programs
reviewSkill: programs
prerequisite: install-logscan
---

## Briefing

The lamp keeper checks the lamp's level from whatever folder she happens to be in. She wants one short command that says how it's set.

## Objective

Write a program and install it as a command named `lamp`, in `~/bin`. The name has no `.py` on the end. `~/bin` is already on the `PATH` of new shells.

`lamp` prints one line: `lamp: ` followed by the value of the environment variable `LAMP_LEVEL`. When `LAMP_LEVEL` isn't set, it prints `lamp: dim`. It must work from any folder.

```text
$ LAMP_LEVEL=bright lamp
lamp: bright
```

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Three things make a file a command: where it is, its first line and its permissions.
2. In Python, `os.environ.get("LAMP_LEVEL", "dim")` reads the variable, or gives `"dim"` when it isn't set.
3. Write `~/bin/lamp` with `#!/usr/bin/env python3` as its first line, then `import os` and one `print`. Finish with `chmod +x ~/bin/lamp`.

## Setup

```bash
mkdir -p bin
echo 'export PATH="$HOME/bin:$PATH"' >> .bashrc
```

## Checks

```python
expect(
    "lamp is a command in a new shell",
    lambda: run("bash -lic 'command -v lamp' 2>/dev/null").out.strip(),
    "/home/ranger/bin/lamp",
    "Save the program as ~/bin/lamp and make it executable.",
)
expect("LAMP_LEVEL=bright lamp", lambda: run("LAMP_LEVEL=bright ~/bin/lamp").out, "lamp: bright\n", "Read LAMP_LEVEL from the environment.")
expect("lamp, with LAMP_LEVEL not set", lambda: run("env -u LAMP_LEVEL ~/bin/lamp").out, "lamp: dim\n", "Use dim when the variable isn't there.")
```

## Hidden checks

```python
expect("It works from another folder, at any level", lambda: run("LAMP_LEVEL='half power' /home/ranger/bin/lamp", "/tmp").out, "lamp: half power\n")
```

## Solution

```bash
# A player writes this in nano.
cat > ~/bin/lamp <<'EOF'
#!/usr/bin/env python3
import os

print("lamp: " + os.environ.get("LAMP_LEVEL", "dim"))
EOF
chmod +x ~/bin/lamp
source ~/.bashrc
lamp
LAMP_LEVEL=bright lamp
```

## Restored

The keeper types four letters from the boat shed and knows the lamp is set. She doesn't have to climb the stairs to look.
