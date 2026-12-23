---
id: write-the-test-first-for-the-agent
kind: terminal
project: signal-board
title: Prove the goal
system: Brief desk
symbol: equipment
scene: repo
repo: ~/signal-board
skills: agent-verification, agent-briefs, testing
---

## Briefing

Long names are cut to fit now, and nobody can tell that they were cut. Ines wants a dot at the end of a shortened name. Her brief has a goal, limits and a check. The agent passes the check on its first try, and the board comes out crooked.

## Objective

A name longer than 12 characters should be cut to 11, with a dot after it. `Northern watchtower` becomes `Northern wa.`, which is 12 characters wide.

1. In `~/signal-board`, run `agent run ~/brief.md`. Then run `python3 -m signalboard data.csv` and look at the columns.
2. Undo the change with `git restore .`.
3. In `test_labels.py`, write a test for the result Ines wants. Use a plain function whose name starts with `test_` and takes no parameters. It must fail on the code as it is now and on the agent's first attempt.
4. Commit the test before you go on.
5. Run the agent again with the same brief. Read the diff, then commit the change.

## Concept

A passing check proves only what the check looks at. Every test here passed because no test has a long name in it. The agent had no way to know, and "`pytest -q` passes" was true.

So ask one question before you send a brief: **would this check fail right now?** If it already passes before the work starts, it can't show that the work was done.

When it does pass, write the missing test first and watch it fail. An exact example works well, because it leaves no room for a near miss. Commit the test on its own, so the agent's change stays separate from yours. Many teams keep that commit on a branch, since the test fails until the work is done.

## Hints

1. Which test in `test_labels.py` uses a name longer than 12 characters? Run `git restore .`, then open the file with `nano test_labels.py`.
2. Compare the whole result. The left side is `station_label("Northern watchtower")`, and the Objective gives the right side.
3. Add `def test_cut_names_end_with_a_dot():` with `assert station_label("Northern watchtower") == "Northern wa."` under it. Run `pytest -q` to see it fail, then `git commit -am "Test that cut names end with a dot"`.

## Root setup

```bash
mkdir -p /usr/local/lib/outpost
cat > /usr/local/lib/outpost/agent-tasks.json <<'JSON'
[{"goal": "dot|long|name|cut|short",
  "attempts": [
    {"say": "put a dot after the cut name",
     "edits": [{"path": "signalboard/labels.py", "old": "    return name[:WIDTH].ljust(WIDTH)", "new": "    if len(name) > WIDTH:\n        name = name[:WIDTH] + \".\"\n    return name.ljust(WIDTH)"}]},
    {"say": "leave room for the dot inside the column",
     "edits": [{"path": "signalboard/labels.py", "old": "    return name[:WIDTH].ljust(WIDTH)", "new": "    if len(name) > WIDTH:\n        name = name[:WIDTH - 1] + \".\"\n    return name.ljust(WIDTH)"}]}
  ]}]
JSON
```

## Setup

```bash
player_git
cd signal-board
sed -i 's/return name.ljust(WIDTH)/return name[:WIDTH].ljust(WIDTH)/' signalboard/labels.py
echo 'Northern watchtower,512' >> data.csv
printf '__pycache__/\n.pytest_cache/\n' > .gitignore
git init -q
git add .
commit_as "Ines Varga" "2026-12-02 09:00" "Print the morning signal board"
cat > ~/brief.md <<'EOF'
# Goal

A station name longer than 12 characters should be cut to 11 and end with a dot,
so the crew can see it was cut.

# Limits

Only change `signalboard/labels.py`.

# Done when

Every test passes when you run `pytest -q`.
EOF
```

## Checks

```python
import json
repo, labels = "~/signal-board", "signalboard/labels.py"
runs = [json.loads(line) for line in (read(repo + "/.git/agent-log.jsonl") or "").splitlines()]
shas = [c["hash"] for c in reversed(commits(repo))]
base = show(repo, shas[0], labels)
cut = "    return name[:WIDTH].ljust(WIDTH)"
first_try = base.replace(cut, '    if len(name) > WIDTH:\n        name = name[:WIDTH] + "."\n    return name.ljust(WIDTH)')
fixed_at = next((i for i, c in enumerate(shas) if show(repo, c, labels) != base), None)

def fails_on(code):
    # The learner's tests, run on another version of labels.py.
    return any(value.startswith("failed") for value in tests_in(copy_of(repo, {labels: code})).values())

results = tests_in(repo)
passing = bool(results) and all(value == "passed" for value in results.values())
check("Your test fails on the old code", fails_on(base), "Compare the whole label for a long name with the result Ines wants.")
check("Your test catches the agent's first attempt", fails_on(first_try), "The first attempt gives Northern wat. with 13 characters. Your test should want Northern wa. instead.")
before = committed(repo, shas[fixed_at - 1] if fixed_at else shas[-1])
check("The test was committed before the fix", before and any(v.startswith("failed") for v in tests_in(before).values()),
      "Commit the failing test on its own, then run the agent.")
check("The agent learned from your test", any(r["result"] == "checked" and r["attempts"] > 1 for r in runs),
      "Run agent run ~/brief.md again once the test is in place.")
check("Every test passes", passing, "Run pytest -q to see what failed.")
check("The change is committed", fixed_at and not changed(repo) and not staged(repo), "Read the agent's diff, then commit it.")
```

## Hidden checks

```python
code = "from signalboard.labels import station_label as s; print([s('Northern watchtower'), s('Twelve chars'), s('Cape')])"
done = run('python3 -c "' + code + '"', cwd=repo)
expect("Only names that are too long get a dot", done.out.strip(), "['Northern wa.', 'Twelve chars', 'Cape        ']",
       "A name of exactly 12 characters already fits.")
```

## Solution

```bash
cd signal-board
agent run ~/brief.md
python3 -m signalboard data.csv
git restore .
# Unattended equivalent of the nano edit.
printf '\n\ndef test_cut_names_end_with_a_dot():\n    assert station_label("Northern watchtower") == "Northern wa."\n' >> test_labels.py
git commit -qam "Test that cut names end with a dot"
agent run ~/brief.md
git --no-pager diff
git commit -qam "End cut names with a dot"
```

## Restored

`Northern wa.` sits squarely in its column. The brief hasn't changed by a word, but this time its check had something to say.
