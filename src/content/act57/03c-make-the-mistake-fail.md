---
id: make-the-mistake-fail
kind: terminal
project: watch-desk
title: Make the mistake fail
system: Measurement room
symbol: instrument
scene: repo
repo: ~/watch-desk
skills: agent-workflow, agent-verification
---

## Briefing

Agents keep leaving debug prints in the watch desk. Each time, someone adds a firmer line to `AGENTS.md`. There are three now, and the prints still turn up on the printed sheet.

## Objective

1. In `~/watch-desk`, run `agent run ~/brief.md`. Its check passes. Find the debug print in the diff.
2. Write a check that fails when any file in `watchdesk` calls `print`. `watchdesk/__main__.py` is the exception, because printing is its job. The check can be a script such as `check.sh` or a new pytest file. Run it now and see it fail.
3. Run `git restore .` and see the check pass. Commit the check, and delete the three lines about prints from `AGENTS.md` in the same commit.
4. Add the check's command to `# Done when` in `~/brief.md`, in its own backticks. If it's a test that `pytest -q` already runs, the brief is fine as it is.
5. Run the agent again. Read the diff and commit the change.

## Concept

Notes work for things an agent can't work out alone, such as how to run the project. They work less well as a guard. An agent can miss a line, and each new line makes the others easier to miss.

When the same mistake comes back, ask whether a program could spot it. If so, write the check. The agent runs it, sees the failure and fixes its own work before you look. The check also catches people. Then take the line out of the notes, so they hold only what still needs saying.

Always watch a new check fail once on the real mistake. A check that can't fail looks just like one that passes.

A script tells its caller the result through its exit code: 0 for a pass, anything else for a failure. This one fails if `grep` finds a match:

```bash
if grep -n "TODO" docs/*.md; then
  exit 1
fi
```

A brief can forget the check. Many agents have **hooks**: commands the tool runs by itself, for example whenever the agent tries to finish, sending it back to work if the check fails. Git has its own. It can run the check before every commit if you put a script in `.git/hooks/pre-commit` and make it executable. Each clone needs its own copy, and `git commit --no-verify` skips it, so shared projects also run their checks on the server.

An agent can edit a check as easily as any other file. If a diff touches one, read that part first. And keep notes for judgement: no script can tell you whether a name is clear.

## Hints

1. Read the lines `git diff` adds in `watchdesk/sheet.py`. The script in the Lesson needs only a new search text and new files to search.
2. Copy that script into `check.sh` with `nano check.sh`. Search for `"print("` in `watchdesk/__init__.py watchdesk/[a-z]*.py`. The pattern skips names that start with an underscore, so `__init__.py` is named on its own and `__main__.py` is left out. Run it with `bash check.sh; echo $?`.
3. After `git restore .`, edit `AGENTS.md`, then run `git add check.sh AGENTS.md` and commit. In the brief, add a line under `# Done when`: `` `bash check.sh` passes. ``

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "order|sort|start|sheet",
  "attempts": [
    {"say": "sort the watches by start time",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "    for name, start, end in roster:", "new": "    ordered = sorted(roster, key=lambda watch: watch[1])\n    print(\"DEBUG\", ordered)\n    for name, start, end in ordered:"},
       {"path": "test_sheet.py", "add": "\n\ndef test_earliest_watch_comes_first():\n    lines = sheet([(\"Mara\", \"14:00\", \"22:00\"), (\"Ines\", \"06:00\", \"14:00\")])\n    assert lines == [\"06:00-14:00 Ines\", \"14:00-22:00 Mara\"]\n"}]},
    {"say": "take the debug print out",
     "edits": [
       {"path": "watchdesk/sheet.py", "old": "    for name, start, end in roster:", "new": "    ordered = sorted(roster, key=lambda watch: watch[1])\n    for name, start, end in ordered:"},
       {"path": "test_sheet.py", "add": "\n\ndef test_earliest_watch_comes_first():\n    lines = sheet([(\"Mara\", \"14:00\", \"22:00\"), (\"Ines\", \"06:00\", \"14:00\")])\n    assert lines == [\"06:00-14:00 Ines\", \"14:00-22:00 Mara\"]\n"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd watch-desk
git init -q
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
cat > AGENTS.md <<'EOF'
# Watch desk

- Run the tests with `pytest -q`.
- `data/roster.csv` is the live roster. Do not edit it.
- Do not leave debug prints in the code.
EOF
git add .
commit_as "Ines Varga" "2026-12-01 09:00" "Print the watch sheet"
echo '- IMPORTANT: remove every debug print before you finish.' >> AGENTS.md
git add .
commit_as "Tomas Reid" "2026-12-03 07:40" "Remind agents about debug prints"
echo '- NEVER leave a print in watchdesk. We mean it this time.' >> AGENTS.md
git add .
commit_as "Mara Okafor" "2026-12-05 07:15" "Remind agents about debug prints again"
cat > ~/brief.md <<'EOF'
# Goal

The sheet should list the watches in order of their start time, earliest first.

# Limits

Only change `watchdesk/sheet.py` and `test_sheet.py`.

# Done when

`pytest -q` passes.
EOF
```

## Checks

```python
import json
repo = "~/watch-desk"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
done = [r for r in runs if r["result"] == "checked"]
guard = done[-1]["commands"] if done else []

def failing(folder):
    # The commands from the last brief that fail in a copy of the project.
    sh("git init -q && git add -A && git commit -qm copy", folder)
    return [c for c in guard if run(c, cwd=folder, timeout=60).code != 0]

def with_print(path, line="print(\"DEBUG\", value)"):
    text = show(repo, "HEAD", path) or ""
    return copy_of(committed(repo), {path: text + f"\n\ndef leftover(value):\n    {line}\n"})

check("You saw the print slip through", len(runs) > 1, "Run the agent once before you write the check, and once after.")
expect("The check passes on the finished project", lambda: failing(copy_of(committed(repo))) if guard else "no command in the brief", [],
       "Commit the check and the agent's change, and use the check's command under # Done when.")
check("It fails when a debug print comes back", lambda: failing(with_print("watchdesk/sheet.py")),
      "Your brief's commands still pass with a print in watchdesk/sheet.py. Put the new check's command in backticks under # Done when and run the agent.")
notes = show(repo, "HEAD", "AGENTS.md") or ""
check("The three reminders are gone from the notes", "pytest" in notes and "roster.csv" in notes
      and not any(line in notes for line in ("Do not leave debug prints", "IMPORTANT: remove every", "NEVER leave a print")),
      "Delete the three lines about prints from AGENTS.md, keep the other two, and commit.")
printed = run("python3 -m watchdesk data/roster.csv", cwd=repo)
order = run("python3 -c \"from watchdesk.sheet import sheet; print(sheet([('B', '14:00', '22:00'), ('A', '06:00', '14:00')]))\"", cwd=repo)
expect("The sheet is in order, with no debug line", order.out.strip(), "['06:00-14:00 A', '14:00-22:00 B']",
       "Run the agent with the new check in the brief.")
check("Everything is committed", len(commits(repo)) > 3 and not changed(repo) and not staged(repo), "Commit the check, then the agent's change.")
```

## Hidden checks

```python
check("The sheet still prints", "06:00-14:00 Ines" in printed.out, "Keep the print in watchdesk/__main__.py.")
check("It catches a print that doesn't say DEBUG", lambda: failing(with_print("watchdesk/sheet.py", "print(value)")),
      "Look for any call to print. The next one may not have the word DEBUG in it.")
check("It looks at the other files too", lambda: failing(with_print("watchdesk/roster.py")) and failing(with_print("watchdesk/__init__.py", "print(value)")),
      "The check should cover every file in watchdesk apart from __main__.py. That includes __init__.py.")
```

## Solution

```bash
cd watch-desk
agent run ~/brief.md
git --no-pager diff
# Unattended equivalent of writing the script in nano.
cat > check.sh <<'EOF'
if grep -n "print(" watchdesk/__init__.py watchdesk/[a-z]*.py; then
  echo "Remove the debug prints above."
  exit 1
fi
EOF
bash check.sh
git restore .
bash check.sh
# Unattended equivalent of the nano edits.
sed -i '/print/d' AGENTS.md
git add check.sh AGENTS.md
git commit -qm "Fail the check on debug prints"
echo '`bash check.sh` passes too.' >> ~/brief.md
agent run ~/brief.md
git --no-pager diff
git commit -qam "List the watches in order"
```

## Restored

The agent leaves a print, reads the failure and takes it out again. Nobody at the desk sees any of it.
