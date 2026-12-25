---
id: add-the-low-stock-list
kind: terminal
project: supply-desk
title: Add the low stock list
system: Reorder desk
symbol: controller
scene: repo
repo: ~/supply-desk
skills: api-design, sql, testing, branches
assessment: true
---

## Briefing

Your fix has been reviewed and merged into `main`. Now the buyer has a request. Every Friday she reads the whole stock list to find what's running out. She'd like the service to tell her.

This is an independent mission. Hints unlock after your second submission.

## Objective

Work in `~/supply-desk` on a new branch called `low-stock`, starting from `main`. Commit your work there and leave `main` where it is.

1. Add `GET /low-stock`. It lists the items with a quantity **below** a limit, lowest quantity first. Items with the same quantity go in SKU order.
2. The limit comes from the query: `GET /low-stock?below=10`. Without it, the limit is 5.
3. Send the same kind of page as `/items`, with `items`, `page`, `per_page`, `total` and `next`. `page` and `per_page` work as they do there. `total` counts only the items on this list.
4. If `below` isn't a whole number of 1 or more, answer `400` with an `error` that mentions `below`.
5. Write tests for it with names starting `test_low_stock_`, in a `test_*.py` file beside the others. Call `respond`, as `test_server.py` does. Between them, the tests must fail if the list includes an item exactly at the limit, if it ignores `below`, or if a bad `below` isn't refused. Write plain functions with no parameters. The checker calls them directly, so pytest fixtures won't work here. Every test must pass.
6. Add `/low-stock` to the endpoints in `README.md`.
7. Write the pull request description in `~/pull-request.md`, outside the project. Use these three headings, with at least one full sentence under each. Name the new endpoint under the first, and say what you ran under the last.

   ```markdown
   ## What changed
   ## Why
   ## How I checked it
   ```

## Concept

Before you write anything, follow one request for `/items` through the project: `respond`, then the function it calls, then the store, then the page. Your endpoint takes the same road. Reuse what's there.

A **pull request** asks teammates to review a branch before it's merged. The description is for someone who hasn't seen the code. It says what's different, who needed it, and what you ran to convince yourself that it works. Four or five plain sentences are enough.

SQLite's `COUNT(*)` accepts a `WHERE` like any other query. Pass values with `?`, never by building the SQL text.

## Hints

1. Read `list_items` in `server.py` and `list_items` in `store.py`. Which lines would be the same for a filtered list, and which wouldn't? Look at where `total` comes from.
2. `whole_number(query, "below", 5)` reads and checks the limit. In the store, use `WHERE quantity < ? ORDER BY quantity, sku LIMIT ? OFFSET ?` for the rows and `SELECT COUNT(*) FROM items WHERE quantity < ?` for the total. Add the path to `respond`.
3. In a test, `desk(8)` from `test_server.py` makes items with quantities 0 to 7. With `below=5`, `P-04` belongs on the list and `P-05` doesn't. For the refusal, check that `/low-stock?below=soon` gives `400`.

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
# The fix from the last mission, merged.
cat >> test_paging.py <<'EOF'


def test_one_item_on_the_last_page():
    assert next_page(4, 10, 41) == 5
    assert next_page(5, 10, 41) is None
EOF
sed -i '/last_row = total - 1/d; s/page \* per_page < last_row/page * per_page < total/' supplydesk/paging.py
git add .
commit_as Ranger "2026-12-15 10:30" "Offer the last page when it holds one item"
```

## Checks

```python
PROJECT = "~/supply-desk"
BRANCH = "low-stock"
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
check("low-stock has a new commit", any(commit["hash"] not in old for commit in commits(PROJECT, BRANCH)),
      "Create the branch with git switch -c low-stock, then commit your work on it.")
expect("main hasn't moved", latest(PROJECT, "main")["message"], "Offer the last page when it holds one item",
       "Your work belongs on low-stock until someone has reviewed it.")

# Everything below looks at the commit, not at files you haven't committed yet.
built = committed(PROJECT, BRANCH)
BAD = ["/low-stock?below=0", "/low-stock?below=-3", "/low-stock?below=soon", "/low-stock?below=2.5", "/low-stock?below="]
served = ask(built, ["/low-stock", "/low-stock?below=6", "walk:/low-stock?below=10&per_page=5", "/low-stock?below=10&per_page=5",
                     "/low-stock?page=0", "walk:/items", "/items/WATR-01", "/low-stock?below=1"] + BAD)

def skus(path):
    reply = served[path]
    if isinstance(reply, list) and reply[0] == 200:
        return [item["sku"] for item in reply[1]["items"]]
    return reply

low = ["PUMP-01", "FUSE-10", "COFF-01", "STOV-01", "BOOT-42"]
expect("/low-stock uses a limit of 5", lambda: skus("/low-stock"), low,
       "Below 5 leaves out items with exactly 5. Lowest quantity first, then SKU.")
expect("/low-stock?below=6", lambda: skus("/low-stock?below=6"), low + ["HAMR-01", "TENT-02"], "The limit comes from below.")
expect("The page says how long this list is",
       lambda: {name: served["/low-stock?below=10&per_page=5"][1][name] for name in ("page", "per_page", "total", "next")},
       {"page": 1, "per_page": 5, "total": 12, "next": 2}, "total counts the items on this list, not every item in the store.")
expect("Following next reaches the whole list", served["walk:/low-stock?below=10&per_page=5"],
       low + ["HAMR-01", "TENT-02", "AXE-01", "RADO-02", "GOGG-01", "COMP-01", "CLMP-02"], "Use page and per_page as /items does.")
def refused(path):
    reply = served[path]
    return isinstance(reply, list) and reply[0] == 400 and "below" in str(reply[1].get("error"))

expect("A bad limit gets 400 and an error about below", lambda: [path for path in BAD if not refused(path)], [],
       "These requests weren't refused.")

results = tests_in(built) if built else {"no commit yet": "failed"}
expect("Every test passes", [name for name, outcome in results.items() if outcome != "passed"], [], "Run pytest to see what failed.")
mine = [name for name, outcome in results.items() if name.startswith("test_low_stock_") and outcome == "passed"]
check("There are tests for the new list", mine, "Start their names with test_low_stock_ and commit them.")

def caught(change):
    # Change what the finished endpoint answers, and see whether a test notices.
    source = read(built + "/supplydesk/server.py") or ""
    broken = source + f"""

_outpost_respond = respond


def respond(conn, method, target, body=b""):
    from urllib.parse import parse_qsl, urlencode, urlsplit
    url = urlsplit(target)
    if method != "GET" or url.path.rstrip("/") != "/low-stock":
        return _outpost_respond(conn, method, target, body)
    query = dict(parse_qsl(url.query, keep_blank_values=True))
    status, data = _outpost_respond(conn, method, target, body)
    {change}
    return status, data
"""
    found = tests_in(copy_of(built, {"supplydesk/server.py": broken}))
    return any(found.get(name, "").startswith("failed") for name in mine)

RERUN = """if status == 200:
        query["below"] = str({limit})
        status, data = _outpost_respond(conn, method, "/low-stock?" + urlencode(query), body)"""
check("Your tests notice an item exactly at the limit", lambda: built is not None and caught(RERUN.format(limit='int(query.get("below", 5)) + 1')),
      "Include an item whose quantity equals the limit, and check that it's left out.")
check("Your tests notice when below is ignored", lambda: built is not None and caught(RERUN.format(limit="10 ** 9")),
      "Include an item well above the limit, and check that it's left out.")
check("Your tests notice when a bad limit is accepted",
      lambda: built is not None and caught('if status == 400:\n        status, data = 200, {"items": [], "page": 1, "per_page": 10, "total": 0, "next": None}'),
      "Send a below that isn't a number and check for 400.")
check("The README mentions /low-stock", "/low-stock" in ((read(built + "/README.md") if built else "") or ""),
      "Add a row to the table of endpoints, and commit it.")

def section(title):
    text = read("~/pull-request.md") or ""
    found = re.search(r"^#+[ \t]*" + re.escape(title) + r"[ \t]*:?[ \t]*\n(.*?)(?=^#+[ \t]|\Z)", text, re.M | re.S | re.I)
    return found.group(1).strip() if found else ""

short = [title for title in ("What changed", "Why", "How I checked it") if len(section(title).split()) < 5]
expect("The description has three filled sections", short, [], "Write ~/pull-request.md with at least one full sentence under each heading.")
check("The description names the endpoint", "/low-stock" in section("What changed"), "Name the new endpoint under What changed.")
check("The description says what you ran", re.search(r"pytest|curl|test", section("How I checked it"), re.I),
      "Say which tests or requests you ran under How I checked it.")
```

## Hidden checks

```python
expect("A list with nothing on it", lambda: (skus("/low-stock?below=1"), served["/low-stock?below=1"][1]["next"]), ([], None))
expect("page is still checked", lambda: served["/low-stock?page=0"][0], 400, "Read page and per_page the way /items does.")
expect("/items still lists everything", lambda: len(served["walk:/items"]), 41, "Leave the full list as it was.")
expect("One item still works", lambda: served["/items/WATR-01"][0], 200, "Leave the other endpoints as they were.")

def original_failures():
    folder = copy_of(built, {name: original("supply-desk/" + name) for name in ("test_paging.py", "test_server.py")})
    return [name for name, outcome in tests_in(folder).items() if outcome != "passed"]

expect("The original tests still pass", lambda: original_failures() if built else "There is no commit to run yet.", [],
       "Keep what the tests already promised.")
```

## Solution

```bash
cd supply-desk
git switch -c low-stock
# Unattended equivalents of the nano edits.
cat >> supplydesk/store.py <<'EOF'


def count_low(conn: sqlite3.Connection, below: int) -> int:
    return conn.execute("SELECT COUNT(*) FROM items WHERE quantity < ?", (below,)).fetchone()[0]


def list_low(conn: sqlite3.Connection, below: int, limit: int, offset: int) -> List[dict]:
    """Items with fewer than this many left, lowest first."""
    rows = conn.execute(
        "SELECT * FROM items WHERE quantity < ? ORDER BY quantity, sku LIMIT ? OFFSET ?",
        (below, limit, offset),
    )
    return [dict(row) for row in rows]
EOF
python3 - <<'EOF'
path = "supplydesk/server.py"
text = open(path).read()
handler = '''def low_stock(conn, query: dict) -> Tuple[int, dict]:
    below = whole_number(query, "below", 5)
    page = whole_number(query, "page", 1)
    per_page = min(whole_number(query, "per_page", DEFAULT_PER_PAGE), MAX_PER_PAGE)
    items = store.list_low(conn, below, per_page, offset_of(page, per_page))
    return 200, envelope(items, page, per_page, store.count_low(conn, below))


'''
route = '''        if method == "GET" and url.path == "/low-stock":
            return low_stock(conn, query)
'''
post = '        if method == "POST" and url.path == "/items":'
text = text.replace("def add_item(", handler + "def add_item(", 1)
text = text.replace(post, route + post, 1)
with open(path, "w") as file:
    file.write(text)
EOF
cat > test_low_stock.py <<'EOF'
from supplydesk.server import respond
from test_server import desk


def test_low_stock_leaves_out_the_limit():
    status, data = respond(desk(8), "GET", "/low-stock?below=3")
    assert status == 200
    assert [item["sku"] for item in data["items"]] == ["P-00", "P-01", "P-02"]
    assert data["total"] == 3


def test_low_stock_refuses_a_bad_limit():
    assert respond(desk(8), "GET", "/low-stock?below=soon")[0] == 400
EOF
sed -i '/^| `POST .items`/i | `GET /low-stock?below=10` | items with fewer than 10 left, lowest first (5 if you leave `below` out) |' README.md
pytest -q
python3 -m supplydesk --port 8080 > server.log 2>&1 &
curl -s --retry 20 --retry-connrefused --retry-delay 1 'http://127.0.0.1:8080/low-stock?below=10' | python3 -m json.tool
kill %1
rm server.log
git add .
git commit -m "List the items that are running low"
printf '%s\n' '## What changed' 'Adds `GET /low-stock`, a paged list of items with a quantity below a limit.' '' > ~/pull-request.md
printf '%s\n' '## Why' 'The buyer reads the whole stock list every Friday to find what is running out.' '' >> ~/pull-request.md
printf '%s\n' '## How I checked it' 'I ran pytest, then asked the running service for the list with curl.' >> ~/pull-request.md
```

## Restored

On Friday the buyer's list is five lines long, and the pump seal is at the top. She approves the pull request before her coffee is cold.

## Explain

A teammate writes the same endpoint but takes `total` from `store.count_items(conn)`. The first page looks right. What goes wrong for someone who follows `next`?

Model answer: `total` counts all 41 items, so `next` keeps pointing at another page after the low items have run out. The reader gets empty pages, and the list claims to be longer than it is. The count needs the same `WHERE` as the rows.

1. Nothing goes wrong, because the rows are already filtered.
   Why not: The rows are right, but `next` is worked out from `total`, and that number is too large.
2. Some low items are listed twice.
   Why not: The rows use the right filter, order and offset, so each one still appears once.
3. (correct) `next` leads past the end of the list to empty pages.
4. The service answers `400` on the second page.
   Why not: A page past the end is still a valid request. It comes back with no items.
