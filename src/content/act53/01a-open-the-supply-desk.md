---
id: open-the-supply-desk
kind: terminal
project: supply-desk
title: Open the supply desk
system: Supply desk
symbol: instrument
scene: repo
repo: ~/supply-desk
skills: reading-files, testing, http
---

## Briefing

Ines built a small web service that tells the outposts what's on the shelves. She has moved to the coast, and the service is yours. You didn't write a line of it. It's in `~/supply-desk`, with a README, some tests and a short Git history.

## Objective

1. Read `README.md` in `~/supply-desk` and look through the commits.
2. Run the tests.
3. Start the service the way the README says, on port 8080.
4. Ask it for the first page of items with `curl`. Report how many items it says there are in total.

## Concept

At the weather post you started with the README, the tests and one run of the program. A web service needs the same routine with two additions.

**Read the history.** `git --no-pager log --oneline` shows what was built first and what changed last. Add `--stat` to see which files each commit touched. Five short lines can save you an hour of reading.

**Run it in the background.** The service keeps running until you stop it, so give the prompt back to yourself and send its output to a file:

```bash
python3 -m supplydesk --port 8080 > server.log 2>&1 &
```

Wait a few seconds, then ask it something:

```bash
curl -s http://127.0.0.1:8080/health
```

JSON on one line is hard to read. `curl -s ... | python3 -m json.tool` prints it with one field per line. Put quotes round an address that contains `?` or `&`, because the shell gives both a meaning of its own.

`kill %1` stops the service. Each mission of this job opens with its own copy of the project, and with nothing running.

## Hints

1. Everything you need is under Usage and Endpoints in the README. Run the commands from the folder that holds it.
2. If `curl` can't connect, look at `server.log`. The service prints its address once it's ready.
3. Run `curl -s http://127.0.0.1:8080/items | python3 -m json.tool`. The field you want is called `total`, near the end.

## Root setup

```bash
ip link set lo up
```

## Setup

```bash
player_git
cd supply-desk
printf '%s\n' '__pycache__/' '.pytest_cache/' 'supply.db' 'server.log' > .gitignore
git init -q
# The last row of the stock list arrives with the last commit.
cp data/items.csv ../items.full
sed -i '$d' data/items.csv
git add .gitignore data supplydesk/__init__.py supplydesk/store.py
commit_as "Ines Varga" "2026-10-05 09:10" "Keep the stock list in SQLite"
git add supplydesk/paging.py test_paging.py
commit_as "Ines Varga" "2026-10-06 14:32" "Split long lists into pages"
git add supplydesk/server.py supplydesk/__main__.py test_server.py
commit_as "Ines Varga" "2026-10-08 11:05" "Answer requests for items"
git add README.md
commit_as "Ines Varga" "2026-10-09 16:20" "Explain how to run the desk"
mv ../items.full data/items.csv
git add data
commit_as "Mara Okafor" "2026-12-14 08:45" "Add water filters to the stock list"
```

## Report

How many items does the service say there are in total?

```text
41
```

## Checks

```python
check("You ran the tests", ran("pytest") or any("-m pytest" in args for args in calls("python3") + calls("python")),
      "Run pytest from ~/supply-desk before you change anything.")
check("You started the service", any("-m supplydesk" in args for args in calls("python3") + calls("python")),
      "Use the second command under Usage in the README.")
check("You asked for the items", any("/items" in args for args in calls("curl")),
      "Send a request to /items with curl while the service is running.")
expect("The total number of items", answer, "41", "Look at total in the answer, not at the number of items on the page.", reveal=False)
```

## Solution

```bash
cd supply-desk
cat README.md
git --no-pager log --oneline
pytest
python3 -m supplydesk --port 8080 > server.log 2>&1 &
# Retrying covers the moment the service needs to start.
curl -s --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:8080/items | python3 -m json.tool
kill %1
```

## Restored

The desk is open again. Before lunch, the first message comes in: something is missing from the printed list.
