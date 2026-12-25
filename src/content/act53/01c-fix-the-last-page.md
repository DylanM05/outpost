---
id: fix-the-last-page
kind: terminal
project: supply-desk
title: Fix the last page
system: Supply desk
symbol: instrument
scene: repo
repo: ~/supply-desk
skills: debugging, testing, branches
---

## Briefing

`next_page` says page 4 is the last one, while page 5 holds the water filters. The tests all pass, so nobody was warned. Fix the function, and leave a test that would have caught it.

## Objective

Work in `~/supply-desk`.

1. Make a branch called `fix-last-page`, starting from `main`.
2. Add a regression test to a `test_*.py` file beside the existing ones. It must fail on the code as you found it and pass after your fix. Write it as a plain `test_` function with no parameters. The checker calls it directly, so pytest fixtures won't work here.
3. Fix the bug. Following `next` from page 1 must return every item once, for any list and any page size, and must never lead to an empty page.
4. Commit the test and the fix on `fix-last-page`. Leave `main` where it is. Every test must pass, including the original ones.

## Concept

Write the test first and watch it fail. A test you've never seen fail might not be testing anything.

The existing tests try 25 items and 20 items with pages of 10. Both give the right answer, so they can't show the bug. Bugs like this one sit at an edge, where one more item changes the answer. For pages of 10, the edges are around 10, 20, 30 and 40 items. Work out by hand what `next` should be on each side of one, then compare that with what the function returns.

Keep the change small. The next person to read it should see one test and one repair.

If you want to see the fix with `curl` as well, stop the service with `kill %1` and start it again. A running Python program keeps the code it started with.

## Hints

1. After page 4 with 10 items on each, how many items has the reader received? How many are there? Which two numbers does the function compare?
2. Import `next_page` in your test and check it for page 4 with 41 items. Then check the page after that, so the fix can't go too far the other way.
3. In `next_page`, there's another page when `page * per_page < total`. Then `git switch -c fix-last-page`, `git add` the two files you changed, and `git commit -m "..."`.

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

## Checks

```python
PROJECT = "~/supply-desk"
BRANCH = "fix-last-page"
import json

# Starts the service from a folder, asks it for some paths, and stops it again.
# "walk:/items" follows next from page to page and collects the SKUs.
ASK = """
import json, os, subprocess, sys, tempfile, time, urllib.error, urllib.request

PORT = "18123"
paths = json.loads(sys.stdin.read())
place = tempfile.mkdtemp()
with open(os.path.join(place, "log"), "w+") as log:
    desk = subprocess.Popen([sys.executable, "-m", "supplydesk", "--port", PORT, "--db", os.path.join(place, "desk.db")],
                            stdout=log, stderr=log)

    def get(path):
        try:
            with urllib.request.urlopen("http://127.0.0.1:" + PORT + path, timeout=10) as reply:
                return [reply.status, json.load(reply)]
        except urllib.error.HTTPError as reply:
            return [reply.code, json.load(reply)]

    def walk(path):
        found, page = [], 1
        join = "&" if "?" in path else "?"
        while page and page <= 60:
            status, data = get(path + join + "page=" + str(page))
            if status != 200:
                return [status, data]
            found += [item["sku"] for item in data["items"]]
            page = data["next"]
        return found

    try:
        for attempt in range(150):
            try:
                get("/health")
                break
            except OSError:
                if desk.poll() is not None:
                    log.seek(0)
                    sys.exit("The service stopped: " + log.read()[-400:])
                time.sleep(0.2)
        answers = {}
        for path in paths:
            try:
                answers[path] = walk(path[5:]) if path.startswith("walk:") else get(path)
            except Exception as problem:
                answers[path] = "No usable answer: " + repr(problem)
        print(json.dumps(answers))
    finally:
        desk.kill()
"""

def ask(folder, paths):
    if folder is None:
        return dict.fromkeys(paths, "There is no commit to run yet.")
    write = run("cat > /tmp/outpost-ask.py", input=ASK)
    done = run("PYTHONPATH=. python3 /tmp/outpost-ask.py", cwd=folder, input=json.dumps(paths), timeout=60)
    if done.code or not done.out.strip():
        return dict.fromkeys(paths, done.err.strip()[-400:] or "The service didn't start.")
    return json.loads(done.out)

old = {commit["hash"] for commit in commits(PROJECT, "main")}
check("fix-last-page has a new commit", any(commit["hash"] not in old for commit in commits(PROJECT, BRANCH)),
      "Create the branch with git switch -c fix-last-page, then commit your test and your fix on it.")
expect("main hasn't moved", latest(PROJECT, "main")["message"], "Add water filters to the stock list",
       "The fix belongs on fix-last-page until someone has reviewed it.")

# Everything below looks at the commit, not at files you haven't committed yet.
fixed = committed(PROJECT, BRANCH)
served = ask(fixed, ["walk:/items"])["walk:/items"]
expect("The printer gets all 41 items", len(served) if isinstance(served, list) else served, 41,
       "Start at page 1 and follow next until it is null.")
results = tests_in(fixed) if fixed else {"no commit yet": "failed"}
expect("Every test passes", [name for name, outcome in results.items() if outcome != "passed"], [], "Run pytest to see what failed.")

def catches_the_bug():
    # Put the original code back under the player's tests. Names their tests
    # may import stay available, but the original functions replace theirs.
    changes = {}
    for name in ("paging", "store", "server"):
        path = f"supplydesk/{name}.py"
        changes[path] = (read(fixed + "/" + path) or "") + f"\nfrom ._original_{name} import *\n"
        changes[f"supplydesk/_original_{name}.py"] = original("supply-desk/" + path)
    before = tests_in(copy_of(fixed, changes))
    return any(outcome == "passed" and before.get(name, "").startswith("failed:")
               and not before[name].startswith(("failed: ImportError", "failed: ModuleNotFoundError"))
               for name, outcome in results.items())

check("A test catches the original bug", lambda: fixed is not None and catches_the_bug(),
      "Your test should fail when the original next_page is back. Try a list with one item on its last page.")
```

## Hidden checks

```python
EDGES = """
from supplydesk import store
from supplydesk.server import respond


def test_outpost_every_edge():
    conn = store.connect(":memory:")
    for total in range(13):
        for per_page in (1, 2, 3, 5, 6):
            seen, page = [], 1
            while page:
                status, data = respond(conn, "GET", f"/items?page={page}&per_page={per_page}")
                assert data["items"] or total == 0, f"{total} items, {per_page} on a page: page {page} is empty"
                seen += [item["sku"] for item in data["items"]]
                page = data["next"]
            assert len(seen) == len(set(seen)) == total, f"{total} items, {per_page} on a page: got {len(seen)}"
        store.add_item(conn, f"P-{total:02d}", f"Part {total:02d}", "parts", 1)
"""

def edge_result():
    return tests_in(copy_of(fixed, {"test_outpost_edges.py": EDGES})).get("test_outpost_every_edge")

expect("Every list size and page size", lambda: edge_result() if fixed else "There is no commit to run yet.", "passed",
       "Check a list that ends exactly at the end of a page, and one with a single item left over.")

def original_failures():
    folder = copy_of(fixed, {name: original("supply-desk/" + name) for name in ("test_paging.py", "test_server.py")})
    return [name for name, outcome in tests_in(folder).items() if outcome != "passed"]

expect("The original tests still pass", lambda: original_failures() if fixed else "There is no commit to run yet.", [],
       "Keep what the tests already promised.")
```

## Solution

```bash
cd supply-desk
git switch -c fix-last-page
# Unattended equivalents of the two nano edits.
cat >> test_paging.py <<'EOF'


def test_one_item_on_the_last_page():
    assert next_page(4, 10, 41) == 5
    assert next_page(5, 10, 41) is None
EOF
sed -i '/last_row = total - 1/d; s/page \* per_page < last_row/page * per_page < total/' supplydesk/paging.py
git add test_paging.py supplydesk/paging.py
git commit -m "Offer the last page when it holds one item"
```

## Restored

The printer runs again, and this time a fifth page comes out with one line on it. Water filter, kitchen, 16.
