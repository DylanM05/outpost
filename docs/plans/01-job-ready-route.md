# Job-Ready Route Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mark one recommended "main road" through Outpost that ends in a final project the learner builds, tests and ships themselves. Label every other region as an optional side trip.

**Architecture:** The route is a static, ordered list of region ids with a one-line reason for each, kept in `src/content/route.ts`. Pure functions in `src/game/route.ts` compute progress and the next route mission from the existing `missions` and `SaveData`. The Continue flow follows the route unless the player turns it off. The Atlas and the top bar show it. The final project is a new side-project region, `act49` ("The open field"), of terminal missions on the relay VM. It is placed after Act IX, so nothing after it can re-lock.

**Tech Stack:** TypeScript, React, Vitest (`renderToStaticMarkup` UI tests), the v86 relay VM checks (`src/relay/checks.ts`: `tests_in`, `copy_of`, `mutant`).

**Spec:** `docs/plans/README.md` (feature 1). Mission format: `docs/AUTHORING.md`.

## Global Constraints

- Never re-lock progress. A restored mission stays restored, and no restored mission may become locked (`isUnlocked`, `src/game/rules.ts:36`).
- New `Profile` fields are optional, and old saves load unchanged through `parseSave`.
- 30-minute sessions: each new mission takes 5–15 minutes, and nothing needs more than 30 minutes in one sitting.
- Each new mission type gets a guided first appearance before any harder version.
- No backend, no AI calls, no analytics.
- Every new mission passes `tests/content.test.ts`, and terminal solutions pass `tests/relay-content.test.ts` when the VM is built (`npm run vm`).
- Copy follows `docs/AUTHORING.md`: plain language, no jargon the learner hasn't been taught.
- Astra implements each task, and Opus reviews the diff. Nothing is pushed or merged without Dylan's OK.

## Route decision (record of rationale)

"Job-ready" means the learner can pass a junior technical screen and can build and ship a small project. The main road is the Python & Systems track up to Act IX, plus Lab I and the new finale:

| Stop | Region | Why it's on the road |
|---|---|---|
| 1 | `act1` Kestrel Ridge | Python fundamentals. Every screen assumes them. |
| 2 | `act2` The survey office | Big-O, searching, sorting and recursion: the core of junior coding screens. |
| 3 | `act3` The relay line | Terminal and files. Every job uses a shell. |
| 4 | `act41` Lab I, The logbook | The first whole program built end to end: arguments, files and exit codes. It rehearses the final project. |
| 5 | `act4` The archive | Git. Every team uses it, and interviewers ask about branches, merges and recovering work. |
| 6 | `act5` The workshop | Classes, modules and pytest: reading and testing multi-file code. |
| 6b | `act50` Job I, The weather post (plan 06) | Working in a codebase you didn't write is most of a junior job. Plan 06 Task 4 adds this stop to `JOB_READY_ROUTE` when it creates the region, not this plan. |
| 7 | `act6` The deep survey | Data structures, DP and functional tools: the rest of the screen material. |
| 8 | `act7` The exchange | HTTP clients, SQL and web APIs: what most junior backend and full-stack work is. |
| 9 | `act8` The grid | Containers, CI and web security basics: how code gets shipped. |
| 10 | `act9` Your own outpost | Scoping, reviewing AI-generated code, contract checks and a production change. |
| 11 | `act49` The open field (new) | The final project, built, tested, reviewed and shipped by the learner. |

Side trips (optional, labelled "Side trip"):
- Arcade (`act44`), Wind (`act46`) and Labs II–IV (`act42`, `act43`, `act45`). They're enrichment.
- Acts X–XXIV. These are specialist depth, past job-ready.
- The JS, TS, SQL, Go and C tracks. They're useful for specific job ads. SQL I is the side trip to recommend most, and its `why` says so.

Size: the main road has about 310 missions today, plus the woven missions from plans 02 and 03. At 30 minutes a day that's roughly 4–6 months. The route meter shows mission counts, so this is visible up front.

---

## Review Focus

1. **Re-locking.** A save with Act IX done and Act X partly done must keep every Act X mission open after `act49` is inserted. Pinned in Task 4.
2. **Off-route position.** A player standing in a side trip (for example the Arcade) presses Continue. They should stay in the side trip until it's finished, not be yanked back to the road. Pinned in Task 2.
3. **Experienced players** (`canSkipAhead`) see the route as a suggestion only. `routeProgress` still reports honestly, and nothing new locks. Pinned in Task 2.
4. **A route toggled off** must make Continue behave exactly as it does today (`campaignContinuation` unchanged). Pinned in Task 3.
5. **The own-idea path** in the final project mustn't be blocked by brief-specific hidden acceptance tests. Pinned in Task 6.

---

### Task 1: Route data

**Files:**
- Create: `src/content/route.ts`
- Test: `tests/route.test.ts`

**Interfaces:**
- Consumes: `REGIONS`, `regionMeta` from `src/content/regions.ts`.
- Produces:
  - `export interface RouteStop { region: string; why: string }`
  - `export const JOB_READY_ROUTE: readonly RouteStop[]` (the 11 stops above; plan 06 later adds `act50` as a 12th, with `why` copied from the table)
  - `export function isOnRoute(regionId: string): boolean`
  - `export const SIDE_TRIP_NOTE: Partial<Record<string, string>>` (only `act28`: "Recommended side trip: most junior job ads ask for SQL.")

- [ ] **Step 1: Write the failing tests**

```ts
test("every route stop is a real region, in play order", () => {
  const order = JOB_READY_ROUTE.map((s) => REGIONS.findIndex((r) => r.id === s.region));
  expect(order.every((i) => i >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
});
test("the road covers every main Python region from Act I to Act IX and ends at the open field", () => {
  const main = REGIONS.slice(0, REGIONS.findIndex((r) => r.id === "act9") + 1)
    .filter((r) => r.track === "python" && !r.sideProject).map((r) => r.id);
  for (const id of main) expect(isOnRoute(id)).toBe(true);
  expect(JOB_READY_ROUTE.at(-1)!.region).toBe("act49");
  expect(isOnRoute("act41")).toBe(true);
  expect(isOnRoute("act44")).toBe(false);
  expect(isOnRoute("act10")).toBe(false);
});
test("every stop explains itself in one line", () => {
  for (const s of JOB_READY_ROUTE) expect(s.why.length).toBeGreaterThan(10);
});
```

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run tests/route.test.ts`. Expected: FAIL, because `src/content/route` can't be resolved.
- [ ] **Step 3: Implement `src/content/route.ts`** with the exports above. The `act49` test fails until Task 4 adds that region. Temporarily mark that assertion `test.todo`, and say so in the commit message.
- [ ] **Step 4: Run to verify it passes.** Run `npx vitest run tests/route.test.ts`. Expected: PASS, with 1 todo.
- [ ] **Step 5: Commit.** `git commit -m "feat(route): define the job-ready main road"`

---

### Task 2: Route progress and the next route mission

**Files:**
- Create: `src/game/route.ts`
- Test: `tests/route.test.ts` (append)

**Interfaces:**
- Consumes: `JOB_READY_ROUTE`, `isOnRoute` (Task 1). `isRestored` and `isUnlocked` from `src/game/rules.ts`. `Mission` and `SaveData`.
- Produces:
  - `export interface RouteProgress { stopsDone: number; stopsTotal: number; missionsDone: number; missionsTotal: number; current: RouteStop | null; next: Mission | null; finished: boolean }`
  - `export function routeProgress(missions: Mission[], save: SaveData, unlockAll?: boolean): RouteProgress`. A stop is done when every mission in that region is restored. `current` is the first stop that isn't done. `next` is the first unrestored, unlocked mission on the route, in route order.
  - `export function routeNext(missions: Mission[], save: SaveData, current: Mission, unlockAll?: boolean): Mission | null`. If `current` is in an off-route region that still has unrestored unlocked missions, return the next one in that region. Otherwise return `routeProgress(...).next`.

- [ ] **Step 1: Write the failing tests.** Use the existing `player()` helper style from `tests/regions.test.ts`.

```ts
test("a new player's next route mission is the first mission of Kestrel Ridge", () => {
  expect(routeProgress(missions, player("new")).next).toBe(missions.find((m) => m.region === "act1"));
});
test("after the workshop the road skips the Arcade and Wind and goes to the deep survey", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const p = routeProgress(missions, player("new", done));
  expect(p.next?.region).toBe("act6");
  expect(p.stopsDone).toBe(6);
});
test("side-trip missions don't count toward the route", () => {
  const arcade = missions.filter((m) => m.region === "act44").map((m) => m.id);
  expect(routeProgress(missions, player("new", arcade)).missionsDone).toBe(0);
});
test("Continue inside an unfinished side trip stays in the side trip", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const arcade = missions.filter((m) => m.region === "act44");
  expect(routeNext(missions, player("new", done), arcade[0])?.region).toBe("act44");
});
test("experienced players get the same honest progress and nothing locks", () => {
  const p = routeProgress(missions, player("experienced"));
  expect(p.stopsDone).toBe(0);
  expect(p.next?.region).toBe("act1");
});
```

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run tests/route.test.ts`. Expected: FAIL, because `routeProgress` isn't defined.
- [ ] **Step 3: Implement** `routeProgress` and `routeNext` in `src/game/route.ts`. Iterate missions grouped by route region, and use `isUnlocked(missions, save, missions.indexOf(m), unlockAll)`.
- [ ] **Step 4: Run to verify it passes.** Run `npx vitest run tests/route.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(route): progress and next mission along the job-ready road"`

---

### Task 3: Continue follows the route (with an off switch)

**Files:**
- Modify: `src/game/save.ts` (the `Profile` interface at :35, the `Action` union at about :89, the reducer next to `set-support` at :183, and `parseSave`)
- Modify: `src/game/rules.ts` (`campaignContinuation`, :245)
- Test: `tests/route.test.ts` (append), `tests/rpg-save.test.ts` or `tests/regions.test.ts` (the save round-trip)

**Interfaces:**
- Consumes: `routeNext` (Task 2).
- Produces:
  - `Profile.route?: "job-ready" | "off"`. Undefined means `"job-ready"`.
  - Action `{ type: "set-route"; route: "job-ready" | "off" }`.
  - `export function followsRoute(profile: Profile | null): boolean`, in `src/game/route.ts`.
  - `campaignContinuation` keeps its signature. When `followsRoute(save.profile)` is true and `current` isn't a maintenance call (`!current.reviewSkill`), it returns `routeNext(...) ?? <existing behaviour>`.

- [ ] **Step 1: Write the failing tests**

```ts
test("finishing the workshop continues to the deep survey on the route", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const last = missions.filter((m) => m.region === "act5").at(-1)!;
  expect(campaignContinuation(missions, player("new", done), last)?.region).toBe("act6");
});
test("with the route off, Continue is unchanged", () => {
  const done = missions.filter((m) => ["act1","act2","act3","act41","act4","act5"].includes(m.region)).map((m) => m.id);
  const save = { ...player("new", done), profile: { ...player("new").profile!, route: "off" as const } };
  const last = missions.filter((m) => m.region === "act5").at(-1)!;
  expect(campaignContinuation(missions, save, last)?.region).toBe("act44");
});
test("a save without a route field loads and follows the route", () => {
  const save = parseSave(JSON.stringify(player("new")));
  expect(followsRoute(save.profile)).toBe(true);
});
test("set-route off persists", () => {
  expect(reducer(player("new"), { type: "set-route", route: "off" }).profile?.route).toBe("off");
});
```

The expected `act44` in the second test is today's behaviour: the next unlocked mission in track order. If the current code yields something else, pin whatever it yields today before changing anything.

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run tests/route.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the `Profile.route` field, the `set-route` reducer case, `parseSave` tolerance (leave the field undefined if it's missing or invalid), `followsRoute`, and the `campaignContinuation` branch.
- [ ] **Step 4: Run to verify it passes.** Run `npm run check`. Expected: typecheck clean, all tests pass.
- [ ] **Step 5: Commit.** `git commit -m "feat(route): Continue follows the job-ready road unless turned off"`

---

### Task 4: The open field region, with no re-locking

**Files:**
- Modify: `src/content/regions.ts`. Insert `{ id: "act49", track: "python", act: "Finale", name: "The open field", sideProject: true, summary: "Plan, build, test, review and ship a project of your own" }` directly after `act9`.
- Create: `src/content/act49/` (missions arrive in Tasks 5–7. Add a placeholder `01a-choose-your-project.md`, the Task 5 mission, so the region isn't empty.)
- Test: `tests/regions.test.ts` (append), `tests/route.test.ts` (un-todo the Task 1 assertion)

**Interfaces:**
- Produces: region id `act49`. Being `sideProject: true` means Act X's entry unlocks through Act IX exactly as before (`rules.ts:41-45`).

- [ ] **Step 1: Write the failing tests**

```ts
test("adding the open field never re-locks Act X for a player who finished Act IX", () => {
  const through9 = missions.slice(0, missions.findLastIndex((m) => m.region === "act9") + 1).map((m) => m.id);
  const firstX = missions.findIndex((m) => m.region === "act10");
  expect(isUnlocked(missions, player("new", through9), firstX)).toBe(true);
});
test("a restored Act X mission stays open whatever the open field holds", () => {
  const someX = missions.filter((m) => m.region === "act10").slice(0, 3).map((m) => m.id);
  const idx = missions.findIndex((m) => m.id === someX[2]);
  expect(isUnlocked(missions, player("new", someX), idx)).toBe(true);
});
test("the open field opens once Act IX is done", () => {
  const through9 = missions.slice(0, missions.findLastIndex((m) => m.region === "act9") + 1).map((m) => m.id);
  expect(regionEntry(missions, "act49", player("new", through9))?.region).toBe("act49");
});
```

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run tests/regions.test.ts tests/route.test.ts`. Expected: FAIL, because the region doesn't exist.
- [ ] **Step 3: Implement.** Insert the region, and add the `act49` boss and atlas entries only if `src/content/bosses.ts` or the map require every region to have one. Check `tests/rpg-content.test.ts`.
- [ ] **Step 4: Run to verify it passes.** Run `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(route): add the open field finale region after Act IX"`

---

### Task 5: Final project, part 1. Choose, plan and build (terminal missions)

**Files:**
- Create in `src/content/act49/`:
  - `01a-choose-your-project.md` (finishes Task 4's placeholder)
  - `01b-write-the-plan.md`
  - `02a-build-the-core.md`
  - `02b-add-the-command.md`
  - `02c-keep-the-data.md`
- Test: `tests/content.test.ts` and `tests/relay-content.test.ts` (existing, they pick up the new files automatically)

**Interfaces:**
- Consumes: the relay checks `tests_in`, `copy_of` and `expect`/`check` (`src/relay/checks.ts`). The setup shell helpers come from `docs/AUTHORING.md`.
- Produces: the project folder `~/project`, with `brief.txt` containing one of `fieldlog`, `stockroom`, `tides` or `own`. Each brief fixes a `core.py` interface, which Tasks 6–7 rely on:
  - `fieldlog`: `add_entry(path: str, text: str, tags: list[str]) -> dict`, `search(path: str, word: str) -> list[dict]`. The CLI is `python fieldlog.py add|search|list`.
  - `stockroom`: `load(path: str) -> dict[str, int]`, `adjust(stock: dict, item: str, change: int) -> dict`, raising `ValueError` below zero. The CLI is `python stockroom.py show|add|take`.
  - `tides`: `read_levels(path: str) -> list[tuple[str, float]]`, `alerts(levels, limit: float) -> list[str]`. The CLI is `python tides.py report FILE --limit N`.

Mission content:
- **01a (guided first appearance).** Explains the finale. The player picks a brief, or `own`, by writing its name to `~/project/brief.txt`, then runs `git init`. Checks: the file holds one valid value, and `~/project/.git` exists.
- **01b.** `README.md` has the headings `## What it does`, `## How to run it` and `## Not building yet`, each non-empty, and there's at least one commit. This turns Act IX's scope-creep lesson into practice.
- **02a–02c.** One checkpoint each, about 15–25 minutes: the core functions, then the command-line entry point, then saving and loading data.
  - For the three briefs, the hidden checks run fixed acceptance tests against the player's `core.py` with `tests_in(copy_of(PROJECT, {"test_outpost_accept.py": ACCEPT}))`.
  - For `own`, the checks are structural only: the named file exists, `python <file> --help` exits 0, and there's a new commit since the last mission.

- [ ] **Step 1: Write each mission's `## Solution`** (shell commands that build a passing project for the `fieldlog` brief) **and `## Checks`** before writing its Briefing, so the content tests fail first.
- [ ] **Step 2: Run to verify.** Run `npm run vm && npx vitest run tests/relay-content.test.ts -t "open field"`. Expected: each new mission's solution passes its checks, and a fresh setup fails them.
- [ ] **Step 3: Write the Briefing, Objective, Concept and Hints** per `docs/AUTHORING.md`. Mark `01a` and `01b` with a guided-style briefing, which counts as the mission type's first appearance.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS. Then time a playthrough of each mission (Dylan or a reviewer). Expected: each takes 30 minutes or less.
- [ ] **Step 5: Commit.** `git commit -m "content(open field): choose, plan and build checkpoints"`

---

### Task 6: Final project, part 2. Prove it with tests

**Files:**
- Create: `src/content/act49/03a-prove-it-with-tests.md`
- Test: the existing content and relay-content tests

**Interfaces:**
- Consumes:
  - `mutant(folder, path, old, new)` and `tests_in` (relay checks).
  - The test-writing skill taught by plan 03. This mission uses plan 03's skill id (see `03-test-writing.md` Interfaces, expected `testing`), and its Concept section refers back to the Act I–II test missions by title.
- Produces: `~/project/test_core.py`.

Checks:
- **Briefs:** the player's tests pass on their own code. Each of 4 hidden mutants of the brief's reference `core.py` (an off-by-one, a wrong comparison, a missing empty-input case, a swallowed error) makes at least one of the player's tests fail. The reference implementation lives in the mission's `## Setup` under `/opt/outpost/reference/<brief>/`.
- **`own`:** there are at least 5 test functions, all passing. The mutation part is skipped and the report says why: "Broken-version checks need a known design. Your own project is checked on its own tests."

- [ ] **Step 1: Write the checks, plus a solution that writes 5 tests killing all 4 `fieldlog` mutants.**
- [ ] **Step 2: Add a negative test to `tests/relay-content.test.ts` for this mission.** It should assert that a solution whose tests only cover the happy path fails at least one mutant check.
- [ ] **Step 3: Run** `npx vitest run tests/relay-content.test.ts -t "prove it"`. Expected: the positive test passes and the negative test fails the expected check.
- [ ] **Step 4: Write the briefing copy, then run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "content(open field): tests must catch broken versions of the brief"`

---

### Task 7: Final project, part 3. Review a teammate's change, then ship

**Blocked on:** plan 02 (find-the-bug), Task 1 of that plan. Plan 02 adds no new `review` kind. Find-the-bug missions are `code` missions with `inspect: stated|unstated` frontmatter and a `## Faults` section, so use that format here, with `inspect: unstated`.

**Files:**
- Create:
  - `src/content/act49/04a-review-a-teammates-change.md` (a plan 02 inspection mission: `inspect: unstated` plus `## Faults`)
  - `src/content/act49/05a-ship-it.md` (`kind: terminal`, `assessment: true`)
- Test: the existing content tests, plus plan 02's inspection content tests

**Interfaces:**
- Consumes: plan 02's review mission format (exact section names come from `02-find-the-bug.md` Task 1 Interfaces). The skill id `testing` comes from plan 03.
- Produces: the route's final assessment. `projectPlan` (`src/game/projects.ts:6`) finds it as the region's assessment mission.

Mission content:
- **04a.** A teammate's change to the `fieldlog` reference implementation adds a `--since DATE` filter. It has 2 bugs, and the count is **not** stated (this is the late-game ramp in the spec). The mission is the same for every brief, so it's self-contained and needs no player code.
- **05a (assessment).**
  - Hidden acceptance tests pass (briefs only).
  - The player's tests pass.
  - The README "How to run it" commands run, exiting 0.
  - The working tree is clean.
  - An annotated tag `v1.0` exists.
  - Hints unlock after 2 submissions, as with every assessment.
  - The Restored text points to the Dossier download if it supports VM folders. If it doesn't, it tells the player to copy `~/project` out with the terminal's existing export.

- [ ] **Step 1: Write the checks and solutions for both missions.** For 04a, include a "fixes a correct line" negative case, if plan 02's checker supports false-positive scoring.
- [ ] **Step 2: Run** `npx vitest run tests/content.test.ts tests/relay-content.test.ts -t "open field"`. Expected: the solutions pass and the starters fail.
- [ ] **Step 3: Write the copy.** In 05a's Restored section, congratulate the player on finishing the route and point to the side trips.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "content(open field): review a teammate's change and ship v1.0"`

---

### Task 8: Show the route (Atlas tags, route meter, toggle)

**Files:**
- Create: `src/components/RouteMeter.tsx`
- Modify:
  - `src/components/AtlasDialog.tsx`: the region list at about :364–390 gets a tag per region, plus `SIDE_TRIP_NOTE` text in the region details.
  - `src/components/Game.tsx`: render `RouteMeter` in the top bar next to the Support menu (about :497).
  - `src/components/Onboarding.tsx`: one line on the final step.
  - `src/styles.css`
- Test: `tests/navigation-ui.test.tsx` (append; uses `renderToStaticMarkup`)

**Interfaces:**
- Consumes: `isOnRoute`, `SIDE_TRIP_NOTE` (Task 1), `routeProgress` and `followsRoute` (Tasks 2–3), and the `set-route` action (Task 3).
- Produces:
  - `export function RouteMeter(props: { missions: Mission[]; save: SaveData; dispatch: (a: Action) => void; unlockAll?: boolean }): JSX.Element | null`
  - It renders "Job-ready route: stop {current} of {stopsTotal}, {missionsDone}/{missionsTotal} missions" and a switch labelled "Follow the route".
  - When the route is finished it shows "Route complete". With the route off it shows only the switch.

- [ ] **Step 1: Write the failing tests**

```ts
test("the atlas tags main-road regions and side trips", () => {
  const html = renderToStaticMarkup(<AtlasDialog {...atlasProps(player("new"))} open />);
  expect(html).toContain("Main road");
  expect(html).toContain("Side trip");
});
test("a new player sees the route meter at stop 1 of 11", () => {
  const html = renderToStaticMarkup(<RouteMeter missions={missions} save={player("new")} dispatch={() => {}} />);
  expect(html).toContain("stop 1 of 11");
  expect(html).toContain("Follow the route");
});
test("with the route off, the meter shows only the switch", () => {
  const save = { ...player("new"), profile: { ...player("new").profile!, route: "off" as const } };
  const html = renderToStaticMarkup(<RouteMeter missions={missions} save={save} dispatch={() => {}} />);
  expect(html).not.toContain("stop 1 of 11");
});
```

Reuse whatever props helper `navigation-ui.test.tsx` already uses for `AtlasDialog`, and name it here when implementing.

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run tests/navigation-ui.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the component, the Atlas tag (`<span className="tag route-tag">Main road</span>` or `Side trip`), the Game top-bar placement and the onboarding line: "Not sure where to go? Follow the job-ready route. Everything else is an optional side trip."
- [ ] **Step 4: Run** `npm run check`, then `npm run dev`. Check in a browser at 1366×768 and at 390px wide that the meter doesn't wrap the top bar. Expected: PASS, and no layout overflow.
- [ ] **Step 5: Commit.** `git commit -m "feat(route): route meter, atlas tags and the follow-route switch"`

---

### Task 9: Docs

**Files:**
- Modify:
  - `docs/ROADMAP.md`: add the route and the open field, and fix the stale "637 missions / 35 acts" counts at :95.
  - `docs/LEARNING.md`: fix the stale counts at :17.
  - `docs/CURRICULUM.md`: mark "Personal project 1" as covered by the open field.
  - `README.md`: add a short "Job-ready route" paragraph after the region list.

- [ ] **Step 1: Count missions with** `ls src/content/act*/*.md | wc -l` **and acts with** `ls -d src/content/act* | wc -l`**, then update the numbers.**
- [ ] **Step 2: Run** `npm run check`. Expected: PASS (the docs aren't tested, but this confirms nothing else moved).
- [ ] **Step 3: Commit.** `git commit -m "docs: job-ready route, open field and current mission counts"`
