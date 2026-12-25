---
id: review-terminal-programs-run-the-new-version
kind: terminal
title: Run the new version
system: Program upkeep
symbol: controller
scene: files
skills: programs
reviewSkill: programs
prerequisite: install-logscan
---

## Briefing

The crew installed a new `signal-check` in `~/bin`, but typing `signal-check` still runs the old one from `~/old-tools`. The old folder can't go yet, because `mast-list` is only there.

## Objective

Change `~/.bashrc` so that in every new shell:

- `signal-check` runs the new version, `~/bin/signal-check`
- `mast-list` still works by its name

Don't move, change or delete any of the programs.

## Concept

Try this maintenance call using what you remember. You can use documentation. If you need a reminder, reveal a hint; a fresh call will return sooner for more practice.

## Hints

1. Two folders hold a program with the same name. Which one does the shell try first?
2. The shell uses the first match on the `PATH`. Read the last lines of `~/.bashrc`: each one puts its folder in front of what is already there.
3. Both folders must stay on the `PATH`, with `~/bin` first. Swap the two `export` lines in `~/.bashrc`, so the one for `~/bin` comes last.

## Setup

```bash
mkdir -p bin old-tools
cat > bin/signal-check <<'EOF'
#!/bin/sh
echo "signal check, version 2: clear"
EOF
cat > old-tools/signal-check <<'EOF'
#!/bin/sh
echo "signal check, version 1: unknown"
EOF
cat > old-tools/mast-list <<'EOF'
#!/bin/sh
echo "masts: north, ridge, shore"
EOF
chmod +x bin/signal-check old-tools/signal-check old-tools/mast-list
echo 'export PATH="$HOME/bin:$PATH"' >> .bashrc
echo 'export PATH="$HOME/old-tools:$PATH"' >> .bashrc
```

## Checks

```python
expect(
    "A new shell runs the new signal-check",
    lambda: run("bash -lic signal-check 2>/dev/null").out.strip(),
    "signal check, version 2: clear",
    "Put ~/bin ahead of ~/old-tools on the PATH, in ~/.bashrc.",
)
expect("A new shell still finds mast-list", lambda: run("bash -lic mast-list 2>/dev/null").out.strip(), "masts: north, ridge, shore", "Keep ~/old-tools on the PATH, after ~/bin.")
check("Other commands still work", lambda: run("bash -lic 'command -v ls' 2>/dev/null").out.strip() != "", "Keep $PATH in each export line.")
expect(
    "The programs are where they were",
    lambda: [read("~/bin/signal-check"), read("~/old-tools/signal-check"), read("~/old-tools/mast-list"), exists("~/bin/mast-list")],
    ['#!/bin/sh\necho "signal check, version 2: clear"\n', '#!/bin/sh\necho "signal check, version 1: unknown"\n', '#!/bin/sh\necho "masts: north, ridge, shore"\n', False],
    "Change only ~/.bashrc. Start over to get the programs back.",
    reveal=False,
)
```

## Solution

```bash
tail -n 2 ~/.bashrc
# A player swaps the two lines in nano.
sed -i '/old-tools/d' ~/.bashrc
sed -i 's|^export PATH="$HOME/bin:$PATH"$|export PATH="$HOME/old-tools:$PATH"\n&|' ~/.bashrc
source ~/.bashrc
signal-check
mast-list
```

## Restored

`version 2: clear`. The old folder stays until somebody rewrites `mast-list`, and it no longer gets in the way.
