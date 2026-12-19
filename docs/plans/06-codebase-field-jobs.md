# Codebase Field Jobs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add "field jobs", terminal missions where the player works in a small project they didn't write. They run it, trace a feature, find and fix a bug with a regression test, and add a small feature. The first job, *The weather post*, opens after Act V.

**Architecture:**
- Projects become **fixtures**: real files under `src/content/fixtures/<project>/`, bundled at build time with `import.meta.glob`.
- A terminal mission names its fixture with `project:` in its front matter. When the mission is prepared, the relay machine copies the fixture into `~/<project>` (unless a saved workspace is restored) and keeps a root-only copy of the originals.
- Checks read those originals through a new `original(path)` helper, which lets a check put the original bug back and confirm the player's regression test catches it.
- The job is a new side-project region, so it can never lock anything a player has already reached.

**Tech Stack:** TypeScript, Vite `import.meta.glob`, Vitest, the v86 relay machine's Python check agent (`src/relay/checks.ts`), Python 3 for the fixture.

**Spec:** [docs/plans/README.md](README.md) (feature 6, global rules 1–8)

## Global Constraints

- **Never re-lock progress.** The job is a `sideProject` region, and no restored mission may become locked (`isUnlocked`, `src/game/rules.ts`). Existing saves load unchanged.
- **30-minute sessions.** Each mission in a job is 10–25 minutes. One job is 4 checkpointed missions.
- **Gentle first appearance.**
  - Job I's first mission is guided (normal hints) and teaches the reading routine: README → entry point → follow one call.
  - Only the last mission is `assessment: true`.
- **No backend, no AI calls, no analytics.** Everything is checked inside the relay machine.
- **Content is tested.**
  - Every new mission passes `tests/content.test.ts`, and `tests/relay-content.test.ts` when the VM is built.
  - Each fixture's own facts are pinned by `tests/python-project.test.ts` using the host `python3`.
- **Authoring:** follow `docs/AUTHORING.md` (terminal mission format and voice). Use plain language and only jargon taught by Act V.
- **First job size:** about 150–300 lines across 3–5 code files, plus a README. Later jobs get bigger and their docs get weaker.
- **Python version:** fixture code must run on the relay machine's Python and the host's. Use only syntax up to Python 3.10: no `match`, and no `X | Y` in annotations evaluated at runtime.
- **Build workflow:** Astra implements each task, and Opus reviews the diff. Nothing is pushed or merged without Dylan's OK.

## Review Focus

1. **The player fixes the bug somewhere else.** They might change `summary.py`, or convert units in `cli.py`. The regression check restores *both* original files with whole-file writes (`{path: text}`), not `(old, new)` replacement, so it never crashes on edited files. Owned by Task 5.
2. **The regression test is in the wrong place.** For example `tests/test_alerts.py`, or a function not starting with `test`. `tests_in` reads only top-level `test_*.py` files, so the Objective names the location and the failing check's hint repeats it. Owned by Task 5.
3. **The "fix" breaks the readings.** If the player makes `readings.py` store km/h, `test_readings.py` fails. The "every test passes" check names the failing test, and a hidden check reruns the original tests on their code. Owned by Task 5.
4. **Report answers come in different shapes.** `alerts.py classify`, `weatherpost/alerts.py, classify()` and `Classify in alerts.py` must all pass. `classify` alone fails, with a hint asking for the file too. Owned by Task 4.
5. **A returning player has a saved workspace from an older fixture.** The saved files win, as for every terminal mission. The originals are always rewritten from the current fixture, and "Start over" brings the new files. Owned by Task 2.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/content/fixtures.ts` (new) | Bundles `src/content/fixtures/**` and exposes `projectFiles(name)` / `projectNames()` |
| `src/content/fixtures/weather-post/**` (new) | Job I's project, the files exactly as the player first sees them |
| `src/content/parse.ts` | Parses the `project:` front matter (terminal only) |
| `src/relay/checks.ts` | `_seed`, the `original(path)` helper and `seedCode(...)` |
| `src/relay/session.ts` | Seeds the fixture in `prepare()` |
| `src/content/regions.ts` | Adds region `act50`, "Job I: The weather post", as a side project before `act6` |
| `src/content/act50/01a–01d-*.md` (new) | The four missions |
| `tests/fixtures.test.ts` (new) | Loader and front-matter validation |
| `tests/python-project.test.ts` | Pins the fixture's facts with host Python |
| `tests/relay-content.test.ts`, `tests/relay-machine.test.ts` | Seeding on the real machine, skipped without a VM |
| `tests/regions.test.ts` | Unlock and no-relock rules for `act50` |
| `docs/AUTHORING.md`, `docs/ROADMAP.md`, `docs/CURRICULUM.md` | Document fixtures, list the job, fix stale mission counts |

---

### Task 1: Project fixtures and the `project:` front matter

**Files:**
- Create: `src/content/fixtures.ts`
- Create: `src/content/fixtures/demo/README.md`, `src/content/fixtures/demo/hello.py` (a two-file fixture used only by tests)
- Modify: `src/content/parse.ts` (front matter, around :151-202)
- Test: `tests/fixtures.test.ts`

**Interfaces:**
- Produces:
  - `projectFiles(name: string): Record<string, string>`: relative path to file text, for example `{"README.md": "...", "weatherpost/alerts.py": "..."}`. Throws `Error("Unknown project: <name>")`.
  - `projectNames(): string[]`
  - `Mission.project: string`: `""` when absent.

- [ ] **Step 1: Write the failing tests**

```ts
import { expect, test } from "vitest";
import { parseMission } from "../src/content/parse";
import { allMissions } from "../src/content";
import { projectFiles, projectNames } from "../src/content/fixtures";

test("a fixture is bundled with its relative paths", () => {
  expect(projectNames()).toContain("demo");
  expect(Object.keys(projectFiles("demo")).sort()).toEqual(["README.md", "hello.py"]);
});

test("an unknown project is an error", () => {
  expect(() => projectFiles("nope")).toThrow("Unknown project: nope");
});

test("project: is read on terminal missions and refused elsewhere", () => {
  // terminalSource(extra) / codeSource(extra) are helpers in this test file. They return the smallest valid
  // terminal and code mission sources (copy act3's shortest terminal mission and act1's first code mission),
  // with `extra` added as a front-matter line.
  expect(parseMission(terminalSource("project: demo"), "x/01a-x.md", "act3").project).toBe("demo");
  expect(parseMission(terminalSource(""), "x/01a-x.md", "act3").project).toBe("");
  expect(() => parseMission(codeSource("project: demo"), "x/01a-x.md", "act1")).toThrow(/project/);
});

test("every mission's project exists", () => {
  for (const m of allMissions.filter(m => m.project)) expect(projectNames()).toContain(m.project);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/fixtures.test.ts`
Expected: FAIL, because `src/content/fixtures` can't be resolved.

- [ ] **Step 3: Implement**
  - In `src/content/fixtures.ts`, use `import.meta.glob<string>("./fixtures/**/*", { query: "?raw", import: "default", eager: true })`. Group the files by their first path segment after `./fixtures/`, keyed by the rest of the path.
  - In `parse.ts`, add `project` to the frontmatter read. It's allowed only when `kind === "terminal"`; otherwise `fail('"project" is only for terminal missions')`. Add it to `noTerminal` as `project: ""`.

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run tests/fixtures.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/fixtures.ts src/content/fixtures/demo src/content/parse.ts tests/fixtures.test.ts
git commit -m "feat(content): bundle project fixtures for terminal missions"
```

---

### Task 2: Seed fixtures into the relay machine, with `original()`

**Files:**
- Modify: `src/relay/checks.ts`:
  - `LIBRARY_PY`: add `_seed` and `original` near `copy_of` (:590), and list `original` in the helper comment (:8-12).
  - Exports: add `seedCode` beside `setupCode` (:706).
- Modify: `src/relay/session.ts` `prepare()` (:239-275)
- Modify: `tests/relay-content.test.ts` `prepare()` (:40-46), so it seeds the same way
- Modify: `docs/AUTHORING.md`: under "Terminal missions", add a "Project fixtures" subsection
- Test: `tests/relay-machine.test.ts`

**Interfaces:**
- Consumes: `projectFiles(name)` (Task 1)
- Produces:
  - `seedCode(name: string, files: Record<string, string>, intoHome: boolean): string`
  - Python `_seed(name, files, into_home)`:
    - Always writes every file to `/var/lib/outpost/originals/<name>/<path>`, root-owned, mode 0700 on the directory.
    - When `into_home` is true, also writes them to `~/<name>/<path>` as the player (`chown -R ranger:ranger`).
  - Python `original(path) -> str`: returns the text of `/var/lib/outpost/originals/<path>`, for example `original("weather-post/weatherpost/alerts.py")`.
  - **Prepare order:**
    1. Root setup.
    2. `seedCode(project, files, false)`.
    3. Restore the saved workspace.
    4. If nothing was restored: `seedCode(project, files, true)`, then setup.

- [ ] **Step 1: Write the failing test** (VM-gated, inside the existing `describe.skipIf(!machineBuilt)` block)

```ts
it("seeds a project into the home folder and keeps root-only originals", async () => {
  await machine.reset();
  await machine.call(seedCode("demo", { "README.md": "hi\n", "pkg/a.py": "x = 1\n" }, true));
  const r = await machine.call<string>(`result = run("cat ~/demo/pkg/a.py && stat -c %U ~/demo/pkg/a.py").out`);
  expect(r).toBe("x = 1\nranger\n");
  expect(await machine.call<string>(`result = original("demo/pkg/a.py")`)).toBe("x = 1\n");
  const denied = await machine.call<number>(`result = run("cat /var/lib/outpost/originals/demo/README.md").code`);
  expect(denied).not.toBe(0); // the player can't read the originals
});

it("seeding without intoHome leaves the home folder alone", async () => {
  await machine.reset();
  await machine.call(seedCode("demo", { "README.md": "hi\n" }, false));
  expect(await machine.call<boolean>(`result = exists("~/demo")`)).toBe(false);
  expect(await machine.call<string>(`result = original("demo/README.md")`)).toBe("hi\n");
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npm run vm` (once, if the VM isn't built), then `npx vitest run tests/relay-machine.test.ts`
Expected: FAIL, because `seedCode` isn't exported.

- [ ] **Step 3: Implement**
  - Add `_seed` and `original` to `LIBRARY_PY`. Have `seedCode` serialize `files` with the existing `py()` helper.
  - In `session.ts` `prepare()`, follow the prepare order above using `projectFiles(mission.project)` when `mission.project` is set.
  - Mirror that order in `relay-content.test.ts` `prepare()`. There's never a saved workspace there, so it always seeds into home.
  - Write the AUTHORING subsection. Cover:
    - Where fixtures live.
    - That the player's copy is `~/<project>`.
    - That later checkpoints adjust the fixture in `## Setup` (small `sed`/heredoc edits) instead of duplicating it.
    - How to use `original()` with `copy_of` to bring a bug back.

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run tests/relay-machine.test.ts tests/relay-content.test.ts && npm run typecheck`
Expected: PASS. Existing terminal missions are unaffected because they have no `project`.

- [ ] **Step 5: Commit**

```bash
git add src/relay/checks.ts src/relay/session.ts tests/relay-machine.test.ts tests/relay-content.test.ts docs/AUTHORING.md
git commit -m "feat(relay): seed project fixtures and expose original() to checks"
```

---

### Task 3: The weather-post fixture

The project is a station's weather reporter that someone else wrote. It reads a CSV log, summarizes each day and raises alerts. It contains **one planted bug**: the gale check compares wind stored in m/s against a km/h threshold, so a real gale never raises an alert. No test covers alerts, which is why the bug got through.

**Files:**
- Create in `src/content/fixtures/weather-post/` (target about 250 lines in total):
  - `README.md` (about 35 lines): what it does, how to run it, one line per file, and a "Known gaps: alerts have no tests yet" line.
  - `weatherpost/__init__.py`: a single docstring line.
  - `weatherpost/__main__.py`: `from .cli import main` / `raise SystemExit(main())`.
  - `weatherpost/readings.py`:
    - A `Reading` dataclass (`station: str`, `time: str` such as `"2026-12-02T14:00"`, `temp_c: float`, `wind_ms: float`).
    - `parse_line(line: str) -> Optional[Reading]`: returns `None` for a malformed row.
    - `load(path: str) -> Tuple[List[Reading], int]`: returns the readings and the count of skipped rows. The CSV header is `station,time,temp_c,wind_ms`.
  - `weatherpost/summary.py`:
    - A `DaySummary` dataclass (`day: str`, `low_c`, `high_c`, `mean_c`, `max_wind_ms`).
    - `summarize(readings) -> List[DaySummary]`: grouped by `time[:10]`, sorted by day.
  - `weatherpost/alerts.py`:
    - `FROST_C = 0`, `GALE_KMH = 62`.
    - `classify(day: DaySummary) -> List[str]`: returns `"FROST"` when `day.low_c <= FROST_C`, then `"GALE"` when `day.max_wind_ms >= GALE_KMH`. **That comparison is the bug.**
  - `weatherpost/cli.py`:
    - `main(argv=None) -> int`, using argparse with one subcommand: `report PATH`.
    - It prints one row per day (`2026-12-01  low -1.5  high 4.0  wind 9.0 m/s  FROST`), then `Skipped N unreadable lines`. It returns 0.
  - `test_readings.py`: 4 tests: a good row; a short row → `None`; a non-number → `None`; `load` counts skips.
  - `test_summary.py`: 3 tests: grouping by day; low/high/mean; max wind.
  - `data/ridge.csv`:
    - The header, then readings from station `KR-RIDGE` for 2026-12-01 to 2026-12-04, 6 rows per day.
    - **Exactly 2** malformed rows: one missing a column, and one with `temp_c` = `n/a`.
    - 2026-12-02 has max wind `19.0` m/s (68.4 km/h, a gale).
    - 2026-12-03 has a low of `-2.5`, giving FROST.
    - No other day reaches 17.2 m/s or freezes.
- Test: `tests/python-project.test.ts` (host `python3`, skipped without it)

**Interfaces:**
- Produces the facts the missions rely on:
  - The report prints `Skipped 2 unreadable lines`.
  - The original code shows no `GALE` anywhere and shows `FROST` only on `2026-12-03`.
  - Replacing `day.max_wind_ms >= GALE_KMH` with `day.max_wind_ms * 3.6 >= GALE_KMH` makes `GALE` appear only on `2026-12-02`.

- [ ] **Step 1: Write the failing test**

```ts
test.skipIf(!python)("the weather post's facts hold for the field-job missions", () => {
  const cwd = mkdtempSync(join(tmpdir(), "outpost-weather-"));
  try {
    for (const [path, text] of Object.entries(projectFiles("weather-post"))) {
      mkdirSync(join(cwd, dirname(path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
    const report = () => spawnSync("python3", ["-m", "weatherpost", "report", "data/ridge.csv"], { cwd, encoding: "utf8" });
    const before = report();
    expect(before.status).toBe(0);
    expect(before.stdout).toContain("Skipped 2 unreadable lines");
    expect(before.stdout).not.toContain("GALE");
    expect(before.stdout.split("\n").filter(l => l.includes("FROST")).map(l => l.slice(0, 10))).toEqual(["2026-12-03"]);
    // the project's own tests pass (plain functions, as tests_in runs them)
    const tests = spawnSync("python3", ["-c", RUN_TEST_FUNCTIONS], { cwd, encoding: "utf8" });
    expect(tests.stdout.trim()).toBe("7 passed");
    // the intended fix produces exactly one gale
    const alerts = join(cwd, "weatherpost/alerts.py");
    writeFileSync(alerts, readFileSync(alerts, "utf8").replace("day.max_wind_ms >= GALE_KMH", "day.max_wind_ms * 3.6 >= GALE_KMH"));
    expect(report().stdout.split("\n").filter(l => l.includes("GALE")).map(l => l.slice(0, 10))).toEqual(["2026-12-02"]);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
```

`RUN_TEST_FUNCTIONS` is a short Python string in the test file. It imports every top-level `test_*.py`, calls each `test*` function, and prints `"<n> passed"`, or the first failure. It's the same rule as `tests_in`.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/python-project.test.ts -t "weather post"`
Expected: FAIL with `Unknown project: weather-post`.

- [ ] **Step 3: Write the fixture files.**
  - Write it as a real, tidy project with short docstrings, so it reads like a colleague's code.
  - The bug must look natural: `GALE_KMH` sits next to a field named `max_wind_ms`, and nothing else hints at it.

- [ ] **Step 4: Run it to see it pass, then check on the relay machine's Python**

Run: `npx vitest run tests/python-project.test.ts -t "weather post"`
Expected: PASS.

The relay-machine run happens in Task 4's relay test.

- [ ] **Step 5: Commit**

```bash
git add src/content/fixtures/weather-post tests/python-project.test.ts
git commit -m "feat(content): add the weather-post field-job fixture"
```

---

### Task 4: Region `act50` and the first two missions (run it, trace it)

> Route: if plan 01 is already built, also add `{ region: "act50", why: "Working in a codebase you didn't write is most of a junior job." }` to `JOB_READY_ROUTE` in `src/content/route.ts`, right after the `act5` stop, and extend plan 01's route test to expect it there.

**Files:**
- Modify: `src/content/regions.ts`: insert after the `act46` entry:
  `{ id: "act50", track: "python", act: "Job I", name: "The weather post", sideProject: true, summary: "Read a project you didn't write, fix a bug and add a feature" }`
- Create: `src/content/act50/01a-run-the-post.md`, `src/content/act50/01b-trace-the-gale.md`
- Test: `tests/regions.test.ts`

**Interfaces:**
- Consumes: `project: weather-post` (Tasks 1–3)
- Produces: mission ids `run-the-post` and `trace-the-gale`. Both are `system: Weather post` with `scene: files`.

**Mission content:**
- **01a `run-the-post`** (guided, normal hints):
  - **Briefing:** the ridge crew left a weather reporter in `~/weather-post` and went down the valley. It's yours now, and there's nobody to ask. Teach the routine: read `README.md`, run the tests (`pytest`), run the program the way the README says.
  - **Report:** "How many lines of `data/ridge.csv` does the report skip as unreadable?" Answer `2`.
  - **Checks:**
    - `ran("pytest") or ran("python3")`, with the hint "Run the tests first, the way the README says."
    - `expect("The report's skipped count", answer, "2")`.
- **01b `trace-the-gale`** (guided):
  - **Briefing:** a crew member reports a real gale on 2 December, but the report shows no `GALE`. Before changing anything, find where the decision is made: start at `cli.py`, follow the call into `summary.py` and `alerts.py`. The Concept section shows `grep -rn GALE .` and reading files with `less`.
  - **Report:** "Which file and function decide whether a day gets a GALE alert? Answer like `alerts.py classify`." Answer `weatherpost/alerts.py classify`.
  - **Checks:**
    - `expect(..., accept=...)`: lowercase the answer, strip `()` and `,`. Pass when it contains both `alerts.py` (or `alerts`) and `classify`.
    - When it has `classify` but no file, the hint is "Name the file as well as the function."

- [ ] **Step 1: Write the failing regions test**

```ts
test("the weather post opens after the workshop and takes nothing away", () => {
  const workshop = missions.filter(m => m.region === "act5");
  const job = missions.filter(m => m.region === "act50");
  const before = player("new", workshop.slice(0, -1).map(m => m.id));
  const after = player("new", workshop.map(m => m.id));
  expect(regionEntry(missions, "act50", before)).toBeNull();
  expect(regionEntry(missions, "act50", after)?.id).toBe("run-the-post");
  expect(regionEntry(missions, "act6", after)?.region).toBe("act6"); // the deep survey stays open
  expect(isUnlocked(missions, after, missions.indexOf(job[1]))).toBe(false);
  // a returning player deep in the deep survey keeps every restored mission open
  const deep = missions.filter(m => m.region === "act6");
  const returning = player("new", [...workshop, ...deep.slice(0, 5)].map(m => m.id));
  for (const m of deep.slice(0, 6)) expect(isUnlocked(missions, returning, missions.indexOf(m))).toBe(true);
});
```

Also add `"act50"` to the existing "arcade and wind farm" list (:219), so the shared-prerequisite rule is pinned.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/regions.test.ts`
Expected: FAIL, because `act50` has no missions.

- [ ] **Step 3: Add the region entry and write both mission files** (AUTHORING terminal format, `project: weather-post`, `## Report`, `## Checks`, `## Solution`, `## Restored`).
  - 01a Solution: `cd weather-post`, `pytest`, `python3 -m weatherpost report data/ridge.csv`.
  - 01b Solution: `grep -rn GALE ~/weather-post/weatherpost`.

- [ ] **Step 4: Run the checks**

Run: `npm run check && npx vitest run tests/relay-content.test.ts -t "run-the-post|trace-the-gale"`
Expected: PASS. In the relay test, checks fail on the untouched setup and pass after the solution plus the report answer.

- [ ] **Step 5: Commit**

```bash
git add src/content/regions.ts src/content/act50/01a-run-the-post.md src/content/act50/01b-trace-the-gale.md tests/regions.test.ts
git commit -m "feat(content): open Job I, the weather post, with run and trace missions"
```

---

### Task 5: Mission 01c, fix the gale with a regression test

**Files:**
- Create: `src/content/act50/01c-fix-the-gale.md`
- Test: `tests/relay-content.test.ts` (existing per-mission run)

**Interfaces:**
- Consumes: `original(path)`, `copy_of`, `tests_in` and `run` (Task 2, existing helpers)
- Produces: mission id `fix-the-gale`. Mission 01d's setup reproduces this mission's solution.

**Mission content** (guided, normal hints):
- **Objective:**
  1. Make the report show `GALE` on 2026-12-02.
  2. Keep `readings.py` storing m/s, since its tests say so.
  3. Add a file `test_alerts.py` at the top of `~/weather-post`, with a test whose name starts with `test_`. It must fail on the original code and pass on yours.
  4. Every test passes.
- **Concept:** a regression test pins a bug you've fixed so it can't come back quietly. It covers the unit mismatch (`× 3.6`) and keeping units in names (`max_wind_ms`).
- **Checks** (in `## Checks`; `PROJECT = "~/weather-post"`):
  - **Gale shown:** use `run("python3 -m weatherpost report data/ridge.csv", cwd=PROJECT).out`. Exactly one line contains `GALE`, and it starts with `2026-12-02`.
  - **Every test passes:** `[n for n, r in tests_in(PROJECT).items() if r != "passed"] == []`, and the failing names are shown.
  - **There is a new test:** `test_alerts.py` exists and defines at least one `test` function. Hint: "Put test_alerts.py in ~/weather-post itself, not in a subfolder."
  - **The test catches the original bug:**
    - Build `buggy = copy_of(PROJECT, {"weatherpost/alerts.py": original("weather-post/weatherpost/alerts.py"), "weatherpost/summary.py": original("weather-post/weatherpost/summary.py")})`.
    - Take the names of tests defined in the player's `test_alerts.py` (regex `^def (test\w*)` on `read(PROJECT + "/test_alerts.py")`).
    - At least one of them is not `"passed"` in `tests_in(buggy)`.
    - Hint: "Your test should fail on the code as you found it. Check it against a reading over 17.2 m/s."
- **Hidden checks:**
  - The original tests pass on the player's code: `copy_of(PROJECT, {"test_readings.py": original(...), "test_summary.py": original(...)})`, then `tests_in` is all passed.
  - Boundary tests, injected as a check-owned `test_outpost_gale.py` via `copy_of`, following the `12a` pattern:
    - `max_wind_ms=17.2` → no `GALE` (61.92 km/h).
    - `17.3` → `GALE`.
    - `0.0` with `low_c=-1` → exactly `["FROST"]`.
- **Solution:**
  - `sed -i 's/day.max_wind_ms >= GALE_KMH/day.max_wind_ms * 3.6 >= GALE_KMH/' ~/weather-post/weatherpost/alerts.py`
  - A heredoc writing `test_alerts.py` with `test_gale_uses_kmh`, which builds a `DaySummary` with `max_wind_ms=19.0` and asserts `"GALE" in classify(day)`.

- [ ] **Step 1: Write the mission file** (Briefing, Objective, Concept, Hints with 3 gentle → specific, Checks, Hidden checks, Solution, Restored).

- [ ] **Step 2: Run the content tests**

Run: `npx vitest run tests/content.test.ts -t "fix-the-gale"`
Expected: PASS, with the checks compiling as Python.

- [ ] **Step 3: Run it on the relay machine**

Run: `npx vitest run tests/relay-content.test.ts -t "fix-the-gale"`
Expected: PASS. Some check fails after setup alone, and all checks (hidden included) pass after the solution.

- [ ] **Step 4: Prove the regression check rejects a useless test.**
  1. Temporarily change the Solution's test to assert only `classify(DaySummary(..., max_wind_ms=0.0, ...)) == []`.
  2. Rerun step 3.
  3. Expected: FAIL on "The test catches the original bug". Revert.

- [ ] **Step 5: Commit**

```bash
git add src/content/act50/01c-fix-the-gale.md
git commit -m "feat(content): add the fix-the-gale regression mission"
```

---

### Task 6: Mission 01d, add `--since` (independent)

**Files:**
- Create: `src/content/act50/01d-add-since.md` (`assessment: true`)
- Test: `tests/relay-content.test.ts` (existing per-mission run), `tests/regions.test.ts`. Assessment placement is already pinned by the existing assessment rules in `tests/content.test.ts`; confirm they pass.

**Interfaces:**
- Consumes: the fixture, plus Task 5's fix, which is reapplied in `## Setup`.
- Produces: mission id `add-since`, the job's finale.

**Mission content:**
- **Setup:** reapply the gale fix with the same `sed`, and write Task 5's `test_alerts.py` via heredoc. This checkpoint starts from a fixed project.
- **Briefing:** the crew wants recent days only. This is an independent mission, and hints unlock after your second submission.
- **Objective:**
  1. `python3 -m weatherpost report data/ridge.csv --since 2026-12-03` shows only 2026-12-03 and 2026-12-04.
  2. Add `since(readings, day)` to `weatherpost/readings.py`. It returns the readings whose date is on or after `day` (a `YYYY-MM-DD` string), in their original order.
  3. Add a test named `test_since_*` in a top-level `test_*.py`.
  4. Update `README.md`'s usage to mention `--since`.
  5. Every test passes.
- **Checks:**
  - Report lines with `--since 2026-12-03` start with exactly `2026-12-03` and `2026-12-04`.
  - Without `--since`, all 4 days still show.
  - Check-owned tests via `copy_of` + `tests_in`:
    - `since([], "2026-12-01") == []`.
    - The boundary day is included.
    - Order is kept.
  - The player has a passing `test_since*`.
  - `"--since" in read(PROJECT + "/README.md")`.
  - Every test passes.
- **Hidden checks:**
  - `--since 12/03` exits with code 2 and prints an error mentioning the date (argparse `type=` validation).
  - The original tests pass on the player's code.
- **Solution:** typed commands. Use heredocs/`sed` for `readings.py`, `cli.py`, `test_readings.py` and README edits.

- [ ] **Step 1: Write the mission file.**

- [ ] **Step 2: Run the content tests**

Run: `npx vitest run tests/content.test.ts -t "add-since"`
Expected: PASS.

- [ ] **Step 3: Run it on the relay machine**

Run: `npx vitest run tests/relay-content.test.ts -t "add-since"`
Expected: PASS.

- [ ] **Step 4: Run the full suite**

Run: `npm run check`
Expected: PASS, with no other region's tests changed.

- [ ] **Step 5: Commit**

```bash
git add src/content/act50/01d-add-since.md
git commit -m "feat(content): finish Job I with an independent --since feature"
```

---

### Task 7: Docs and Dylan's play-through

**Files:**
- Modify: `docs/ROADMAP.md`: list Job I as done, and Jobs II–III as planned (see below). Correct the stale "637 missions in 35 acts" counts from `src/content` (count the files; don't guess).
- Modify: `docs/CURRICULUM.md`: under the "AI-assisted development / code review / test design" row, note that field jobs cover "reading unfamiliar code, regression tests, small features".
- Modify: `docs/LEARNING.md`: the same stale counts.

- [ ] **Step 1: Update the three docs.** Recount missions with `ls src/content/act*/*.md | wc -l` and per track from `regions.ts`.
- [ ] **Step 2: Run the full suite**

Run: `npm run check`
Expected: PASS.

- [ ] **Step 3: Manual play-through by Dylan.** Play all four missions in the browser (`npm run dev`) without AI. Note the time for each.
  - Pass if each takes 10–25 minutes, and if you never felt lost for more than about 5 minutes before a hint helped.
  - Record the results in `docs/plans/07` check-in notes.
  - Any mission over 30 minutes gets split before Job II starts.
- [ ] **Step 4: Commit**

```bash
git add docs/ROADMAP.md docs/CURRICULUM.md docs/LEARNING.md
git commit -m "docs: add Job I to the roadmap and correct mission counts"
```

---

## Later jobs (not in this plan)

These are planned after Dylan's play-through confirms the format. Each gets its own plan using the same fixture mechanism. No new engine work is expected.

- **Job II: "The supply desk"**, after Act VII (the exchange).
  - About 600 lines, 6–8 files: a small HTTP API over SQLite using the standard library.
  - The README gives only run instructions.
  - The bug is an off-by-one in pagination that shows up as a missing record.
  - The feature is a new filtered endpoint, with a test.
- **Job III: "The night shift"**, after Act IX.
  - About 1,200 lines, no README, and a Git history built with `as_crew`.
  - The bug is a regression the player finds with `git bisect` (taught in Act IV).
  - The feature is a backward-compatible change request.
  - The finale reviews a teammate's branch, which ties into find-the-bug (plan 02).
