---
id: trace-the-missing-item
kind: terminal
project: supply-desk
title: Trace the missing item
system: Supply desk
symbol: instrument
scene: repo
repo: ~/supply-desk
skills: debugging, http, reading-files
---

## Briefing

"We shelved sixteen water filters on Monday. They aren't on the printed stock list. Everything else is." The printer reads the list from your service, ten items at a time. It starts at page 1 and follows `next` until there's no next page.

## Objective

Find out why the water filter never reaches the printer.

1. Start the service and follow the pages the way the printer does.
2. Find the function that makes the wrong decision. Report its file and its name.

Leave the project's files as you found them. The fix comes in the next mission.

## Concept

First make the problem happen yourself. Then cut the search in half with each question you ask.

- **Is the item there at all?** Its row is in `data/items.csv`. Ask the service for that one item by its SKU. If it answers, the item was loaded, and the trouble is in the list.
- **Is the page wrong, or does the reader never get there?** Compare what `total` promises with what you've counted. Then ask for a page the printer never asked for.

Read the last answer the printer got, field by field. One of the fields tells the printer to stop.

When you know which field is wrong, follow it back through the code. Start at `respond` in `supplydesk/server.py`, which receives every request. See which function it calls for `/items`, and what that function calls. `grep -rn '"next"' supplydesk` shows where a field is filled in.

One more clue is worth a look. `git --no-pager log --stat` shows that no code has changed since October, and the list was fine until Monday. So ask what did change on Monday, and what that did to the numbers.

## Hints

1. Ask for pages 1, 2, 3 and 4 with `curl -s 'http://127.0.0.1:8080/items?page=4' | python3 -m json.tool`. What does page 4 say about `next`? How many items have you seen by then?
2. Now ask for page 5 yourself. The rows are right. So look for the code that decides whether there is another page.
3. `envelope` in `supplydesk/paging.py` fills in `next` by calling another function in the same file. That function is the one to report.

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

Which file and function decide that there's no page after page 4? Give both names, for example `server.py respond`.

```text
supplydesk/paging.py next_page
```

## Checks

```python
PROJECT = "~/supply-desk"
words = re.findall(r"\w+", answer().lower())
if "next_page" in words:
    hint = "Name the file as well as the function."
elif "envelope" in words:
    hint = "Close. envelope sends the answer on. Which function gives it the value of next?"
else:
    hint = "Find the function that works out the value of next."
expect("Where the list decides to stop", answer, "file and function", hint, accept=lambda _: "paging" in words and "next_page" in words)
check("The project's files are unchanged", not changed(PROJECT) and not staged(PROJECT),
      "git status shows what changed. git restore puts a file back.")
```

## Solution

```bash
cd supply-desk
python3 -m supplydesk --port 8080 > server.log 2>&1 &
curl -s --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:8080/items/WATR-01
curl -s 'http://127.0.0.1:8080/items?page=4' | python3 -m json.tool
curl -s 'http://127.0.0.1:8080/items?page=5' | python3 -m json.tool
grep -rn '"next"' supplydesk
kill %1
```

## Restored

You reply to the printer room: the water filters are in the database, on a page nobody is told about. The list worked for months because it held exactly forty items.
