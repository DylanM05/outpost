# No-help Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an opt-in no-help setting (Challenge starters everywhere, hints locked until two submissions, no reference solution, no easier-start offer, no diagnostic scan, optional timer that never fails you) that records no-help passes separately, plus a "blind replay" that replays a finished region from empty editors without losing saved progress or drafts.

**Architecture:** One rule, `noHelpActive(mission, save)`, feeds the existing gates in `src/game/rules.ts` (`supportChoice`, `hintsUnlocked`, `canViewSolution`, `easierStart`, `lessonStartsOpen`). Passes made under no-help add optional fields to the existing `Completion` record. That keeps adaptive support and RPG credit working, and `noHelpStats` reads the no-help history back out. Blind replay stashes the region's per-mission working state (drafts, hints, submits, pins, viewed solutions), clears it for the run, and restores it when the run ends. Restored status lives in append-only `completions`, so it is never touched.

**Tech Stack:** React + TypeScript, Vitest (`renderToStaticMarkup` for UI tests), the save reducer in `src/game/save.ts`.

**Spec:** [docs/plans/README.md](README.md) (feature 4, global rules 1–5)

## Global Constraints

- Old saves load unchanged. Every new save field is optional. A malformed new field is **dropped** on load, never a reason to reject the whole save (`parseSave` returns `null` for bad legacy fields; don't copy that for new fields).
- No backend, no analytics. Everything stays in the `outpost.save` localStorage document.
- No-help is opt-in. It's off by default, and turning it off restores the current behaviour.
- The timer is informational only. It never fails, blocks or penalizes a submission.
- Never re-lock progress. Blind replay never removes a `completions` entry.
- Maintenance calls (`mission.reviewSkill`) are already closed-book. No-help doesn't change them and never records them.
- Copy is plain language and follows `docs/AUTHORING.md`.

## Review Focus

1. **A save with a corrupt `noHelp` / `blindRun` value** (e.g. hand-edited backup): the save still loads, with the bad field dropped. Test: Task 1.
2. **Closing the tab mid blind-replay**: on reload the run is still active, and "End replay" restores every stashed draft exactly. Test: Task 5.
3. **Turning no-help off on a mission the player had pinned to Guided earlier**: the pin applies again, and nothing was deleted while no-help was on. Test: Task 2.
4. **A region with only terminal missions (e.g. Act III)**: blind replay isn't offered, since terminal files live in IndexedDB and aren't stashed. Test: Task 5.
5. **Editing a draft during a blind run, then ending the run**: the blind draft is discarded and the pre-run draft comes back. No blind code leaks into normal play. Test: Task 5.

---

### Task 1: Save shape, loading and the no-help setting

**Files:**
- Modify: `src/game/save.ts` (types near lines 37–84, `Action` union, `reducer`, `parseSave` at ~341)
- Test: `tests/no-help.test.ts` (create)

**Interfaces:**
- Produces:
  - `export interface NoHelpSettings { enabled: boolean; timer: boolean }`
  - `Completion` gains `noHelp?: true; blind?: true; seconds?: number`
  - `SaveData` gains `noHelp?: NoHelpSettings; noHelpStarted?: Record<string, string>; blindRun?: BlindRun; blindHistory?: BlindRunSummary[]`
  - `export interface BlindRun { region: string; startedAt: string; missionIds: string[]; stash: BlindStash }`
  - `export interface BlindStash { drafts: Record<string, string>; hintsRevealed: Record<string, number>; submits: Record<string, number>; missionSupport: Record<string, SupportLevel>; solutionsViewed: Record<string, boolean> }`
  - `export interface BlindRunSummary { region: string; startedAt: string; endedAt: string; total: number; passed: number; clean: number }`
  - Action `{ type: "set-no-help"; enabled: boolean; timer: boolean }`

- [ ] **Step 1: Write the failing tests** in `tests/no-help.test.ts`

```ts
test("a save from before no-help loads unchanged", () => {
  const old = { ...emptySave(), profile: { experience: "new", background: [], support: "guided" } };
  const raw = JSON.stringify(old);
  expect(parseSave(raw)).toEqual({ ...emptySave(), ...old });
  expect(parseSave(raw)!.noHelp).toBeUndefined();
});

test("a malformed no-help field is dropped, not the whole save", () => {
  const raw = JSON.stringify({ ...emptySave(), drafts: { a: "x" }, noHelp: "yes", blindRun: { region: 3 }, blindHistory: [{}] });
  const loaded = parseSave(raw)!;
  expect(loaded.drafts).toEqual({ a: "x" });
  expect(loaded.noHelp).toBeUndefined();
  expect(loaded.blindRun).toBeUndefined();
  expect(loaded.blindHistory).toBeUndefined();
});

test("set-no-help turns the setting on and off without touching progress", () => {
  const save = { ...emptySave(), drafts: { a: "x" } };
  const on = reducer(save, { type: "set-no-help", enabled: true, timer: false });
  expect(on.noHelp).toEqual({ enabled: true, timer: false });
  expect(on.drafts).toEqual({ a: "x" });
  expect(reducer(on, { type: "set-no-help", enabled: false, timer: false }).noHelp).toEqual({ enabled: false, timer: false });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/no-help.test.ts`. Expected: FAIL (unknown action `set-no-help`, and the malformed fields are kept).

- [ ] **Step 3: Implement** the types and the `set-no-help` reducer case. In `parseSave`, add `sanitizeNoHelp(data)` before the final `return`. It deletes `noHelp` unless both flags are booleans, and deletes `noHelpStarted` unless it's an object of ISO strings. It deletes `blindRun` unless `region` is a string, `startedAt` parses, `missionIds` is a string array and `stash` has all five object keys. It deletes `blindHistory` unless every entry has the six summary fields with the right types. Completion validation is unchanged: the extra optional fields pass through.

- [ ] **Step 4: Run** `npx vitest run tests/no-help.test.ts tests/support.test.ts tests/rpg-save.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**: `git add src/game/save.ts tests/no-help.test.ts && git commit -m "feat(no-help): save fields, safe loading and the setting"`

---

### Task 2: No-help rules

**Files:**
- Modify: `src/game/rules.ts` (`SupportChoice.source`, `supportChoice` ~152, `easierStart` ~176, `canViewSolution` ~185, `lessonStartsOpen` ~212, `hintsUnlocked` ~217)
- Test: `tests/no-help.test.ts`

**Interfaces:**
- Consumes: `SaveData.noHelp`, `SaveData.blindRun` (Task 1)
- Produces:
  - `export function inBlindRun(mission: Mission, save: SaveData): boolean` (true when `save.blindRun?.missionIds` includes the id)
  - `export function noHelpActive(mission: Mission, save: SaveData): boolean` (`!mission.reviewSkill && (save.noHelp?.enabled === true || inBlindRun(mission, save))`)
  - `SupportChoice.source` adds `"no-help"`

- [ ] **Step 1: Write the failing tests** (reuse the `byId`/`player`/`done` helpers pattern from `tests/support.test.ts`)

```ts
const noHelp = (s: SaveData): SaveData => ({ ...s, noHelp: { enabled: true, timer: false } });

test("no-help starts every code mission at Challenge, ahead of pins and fixed support", () => {
  const save = noHelp({ ...player("guided"), missionSupport: { "restore-power": "guided" } });
  save.profile!.fixedSupport = "guided";
  expect(supportChoice(byId("restore-power"), save, allMissions)).toEqual({ level: "challenge", source: "no-help", step: null });
});

test("turning no-help off brings back the player's pin", () => {
  const save = { ...player("guided"), missionSupport: { "restore-power": "guided" as const }, noHelp: { enabled: false, timer: false } };
  expect(supportChoice(byId("restore-power"), save, allMissions).source).toBe("mission");
});

test("no-help locks hints until the second submission, on any mission", () => {
  const m = byId("restore-power");
  expect(hintsUnlocked(m, noHelp(player("guided")))).toBe(false);
  expect(hintsUnlocked(m, noHelp({ ...player("guided"), submits: { [m.id]: 2 } }))).toBe(true);
});

test("no-help offers no reference solution, no easier start and a closed lesson", () => {
  const m = byId("restore-power");
  const stuck = noHelp({ ...player("guided"), submits: { [m.id]: STUCK_SUBMITS }, hintsRevealed: { [m.id]: m.hints.length } });
  expect(canViewSolution(m, stuck)).toBe(false);
  expect(easierStart(m, stuck, supportChoice(m, stuck, allMissions))).toBeNull();
  expect(lessonStartsOpen(m, stuck, "challenge")).toBe(false);
});

test("maintenance calls are unaffected by no-help", () => {
  expect(noHelpActive(reviewMissions[0], noHelp(player("guided")))).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run tests/no-help.test.ts`. Expected: FAIL (`noHelpActive` is not exported).

- [ ] **Step 3: Implement.** In `supportChoice`, right after the assessment and maintenance returns, add: `if (noHelpActive(mission, save)) return { level: "challenge", source: "no-help", step: null }`. Pins aren't deleted, only outranked. `hintsUnlocked` returns `(save.submits[id] ?? 0) >= ASSESSMENT_HINT_THRESHOLD` when `mission.assessment || noHelpActive(...)`. `canViewSolution` and `lessonStartsOpen` return `false`, and `easierStart` returns `null`, when `noHelpActive`. Inspection missions (plan 02) have only a shared `## Starter`, and `parse.ts` sets `starters.challenge` to it, so no-help still shows the code to inspect. Pin that with a test, `"no-help keeps the shared starter of a mission with one starter"`: a mission with only `## Starter` gets the same code under `supportChoice` → challenge. Update `Bench.tsx`'s support caption switch (~245) with a `"no-help"` case: `"Challenge support, no-help mode"`.

- [ ] **Step 4: Run** `npx vitest run tests/no-help.test.ts tests/support.test.ts`. Expected: PASS (existing support tests unchanged).

- [ ] **Step 5: Commit**: `git commit -am "feat(no-help): rules for starters, hints, solutions and lessons"` (add the test file too)

---

### Task 3: Recording no-help attempts and the pass rate

**Files:**
- Modify: `src/game/save.ts` (`submitted` action type and reducer case ~215)
- Modify: `src/game/rules.ts` (add stats)
- Test: `tests/no-help.test.ts`

**Interfaces:**
- Consumes: `noHelpActive` (Task 2)
- Produces:
  - `submitted` action gains `noHelp?: boolean; seconds?: number`. The caller sets `noHelp` from `noHelpActive`.
  - `export interface NoHelpStats { started: number; passed: number; clean: number }`
  - `export function noHelpStats(save: SaveData): NoHelpStats`:
    - `started` counts distinct missions in `noHelpStarted` ∪ missions with a `noHelp` completion.
    - `passed` counts distinct missions with a `noHelp` completion.
    - `clean` counts distinct missions whose **latest** `noHelp` completion is `solvedCleanly`.

- [ ] **Step 1: Write the failing tests**

```ts
test("a no-help submit marks the mission started, and a pass is recorded with its time", () => {
  const s0 = player("guided");
  const s1 = reducer(s0, { type: "submitted", missionId: "restore-power", passed: false, support: "challenge", alsoRestores: [], noHelp: true, now: "2026-12-20T10:00:00.000Z" });
  expect(s1.noHelpStarted).toEqual({ "restore-power": "2026-12-20T10:00:00.000Z" });
  const s2 = reducer(s1, { type: "submitted", missionId: "restore-power", passed: true, support: "challenge", alsoRestores: [], noHelp: true, seconds: 312 });
  expect(s2.completions["restore-power"].at(-1)).toMatchObject({ noHelp: true, seconds: 312, submits: 2 });
  expect(s2.noHelpStarted!["restore-power"]).toBe("2026-12-20T10:00:00.000Z");
});

test("normal passes record no no-help fields", () => {
  const s = reducer(player("guided"), { type: "submitted", missionId: "restore-power", passed: true, support: "guided", alsoRestores: [] });
  expect(s.completions["restore-power"][0]).not.toHaveProperty("noHelp");
  expect(s.noHelpStarted).toBeUndefined();
});

test("the pass rate counts unfinished attempts and only the latest clean result", () => {
  const save = {
    ...player("guided"),
    noHelpStarted: { a: "2026-12-20T10:00:00.000Z", b: "2026-12-20T10:00:00.000Z", c: "2026-12-20T10:00:00.000Z" },
    completions: { a: [done({ noHelp: true })], b: [done({ noHelp: true, hintsUsed: 1 })] },
  };
  expect(noHelpStats(save)).toEqual({ started: 3, passed: 2, clean: 1 });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/no-help.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.** In the `submitted` case, when `action.noHelp` is true, set `noHelpStarted[missionId] ??= at` on every submit. On a pass, add `noHelp: true`, plus `seconds` when it's a finite number ≥ 0, plus `blind: true` when `save.blindRun?.missionIds.includes(missionId)`. Write `noHelpStats` in `rules.ts`.

- [ ] **Step 4: Run** `npx vitest run tests/no-help.test.ts tests/support.test.ts tests/rpg.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**: `git commit -am "feat(no-help): record attempts, times and the pass rate"`

---

### Task 4: No-help controls, timer and wiring in the game

**Files:**
- Create: `src/components/NoHelpTimer.tsx`
- Modify: `src/components/Game.tsx` (topbar ~495; the three `submitted` dispatches ~357, ~374, ~439)
- Modify: `src/components/Brief.tsx` (scan rows ~281–300)
- Modify: `src/components/Bench.tsx` (render the timer near the submit row)
- Test: `tests/no-help-ui.test.tsx` (create)

**Interfaces:**
- Consumes: `noHelpActive`, `SaveData.noHelp`, the `submitted` fields `noHelp`/`seconds`
- Produces:
  - `export function formatElapsed(seconds: number): string`, returning `"m:ss"` (e.g. `formatElapsed(65) === "1:05"`, `formatElapsed(3600) === "60:00"`).
  - `NoHelpTimer` props: `{ missionId: string; onTick: (seconds: number) => void }`. It counts only while `document.visibilityState === "visible"` and resets when `missionId` changes.

- [ ] **Step 1: Write the failing tests** (static markup, following `tests/maintenance-ui.test.tsx`)

```ts
test("formatElapsed shows minutes and padded seconds", () => {
  expect(formatElapsed(0)).toBe("0:00");
  expect(formatElapsed(65)).toBe("1:05");
  expect(formatElapsed(3600)).toBe("60:00");
});

test("with no-help on, the support picker is locked to Challenge and explains why", () => {
  const save = { ...emptySave(), profile: { experience: "new", background: [], support: "guided" }, noHelp: { enabled: true, timer: false } } as SaveData;
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("No-help mode is on: every mission starts from Challenge.");
  expect(html).toMatch(/<select[^>]*disabled=""/);
  expect(html).toContain("Hints unlock after your second submission");
  expect(html).not.toContain("scan-trigger");
});

test("the timer only renders when no-help and the timer are both on", () => {
  const base = { ...emptySave(), profile: { experience: "new", background: [], support: "guided" } } as SaveData;
  const render = (s: SaveData) => renderToStaticMarkup(<Game save={s} profile={s.profile!} dispatch={() => {}} />);
  expect(render({ ...base, noHelp: { enabled: true, timer: true } })).toContain('class="no-help-timer"');
  expect(render({ ...base, noHelp: { enabled: true, timer: false } })).not.toContain('class="no-help-timer"');
});
```

- [ ] **Step 2: Run** `npx vitest run tests/no-help-ui.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - **Topbar:** add a checkbox labelled "No help" beside the Support picker. When it's checked, show a second checkbox, "Show timer". Both dispatch `set-no-help`.
  - **Support picker:** while `noHelpActive`, show `challenge`, set `disabled`, and use the `title` "No-help mode is on: every mission starts from Challenge.". Also render that sentence as visually-hidden text so it's in the markup.
  - **Brief:** hide both diagnostic-scan rows when `noHelpActive`.
  - **Game:** keep `elapsedRef` updated by `NoHelpTimer.onTick`. Pass `noHelp: noHelpActive(target, save)` and `seconds: save.noHelp?.timer ? elapsedRef.current : undefined` on every `submitted` dispatch. Debug-complete passes `noHelp: false`.
  - **Bench:** render `<span className="no-help-timer">` from `formatElapsed`.

- [ ] **Step 4: Run** `npx vitest run tests/no-help-ui.test.tsx tests/maintenance-ui.test.tsx tests/navigation-ui.test.tsx`. Expected: PASS.

- [ ] **Step 5: Commit**: `git add src/components tests/no-help-ui.test.tsx && git commit -m "feat(no-help): topbar controls, timer and submit wiring"`

---

### Task 5: Blind replay state

**Files:**
- Modify: `src/game/save.ts` (actions `blind-start`, `blind-end`)
- Modify: `src/game/rules.ts` (blind helpers)
- Test: `tests/blind-replay.test.ts` (create)

**Interfaces:**
- Consumes: `BlindRun`, `BlindStash`, `BlindRunSummary` (Task 1); `solvedCleanly`, `isRestored`
- Produces:
  - `export function blindReplayMissions(missions: Mission[], region: string): Mission[]`: `code` and `predict` missions in the region, in play order, with no `reviewSkill`. Terminal missions are excluded.
  - `export function canStartBlindReplay(missions: Mission[], save: SaveData, region: string): boolean`: no active run, the list isn't empty, and every listed mission is restored.
  - `export function blindPassed(save: SaveData, missionId: string): Completion | null`: the first `blind` completion at or after `blindRun.startedAt`.
  - `export function blindProgress(save: SaveData): { done: number; total: number }`
  - `export function shownAsRestored(mission: Mission, save: SaveData): boolean`: `isRestored && !(inBlindRun && !blindPassed)`.
  - Action `{ type: "blind-start"; region: string; missionIds: string[]; now?: string }`. It moves those ids' entries from `drafts`, `hintsRevealed`, `submits`, `missionSupport` and `solutionsViewed` into `stash`, deletes them from the live records, sets `blindRun`, and sets `currentMission` to `missionIds[0]`. It's a no-op if a run is active or `missionIds` is empty.
  - Action `{ type: "blind-end"; now?: string }`. It deletes the live entries for the run's ids, writes the stash back, appends a `BlindRunSummary` (`clean` counts `blindPassed` completions that are `solvedCleanly`), and removes `blindRun`.

- [ ] **Step 1: Write the failing tests**

```ts
test("blind replay is offered only for a finished region with code or predict missions", () => {
  const act1 = blindReplayMissions(missions, "act1");
  expect(act1.length).toBeGreaterThan(0);
  expect(act1.every((m) => m.kind !== "terminal" && !m.reviewSkill)).toBe(true);
  expect(blindReplayMissions(missions, "act3")).toEqual([]);
  const finished = { ...emptySave(), completions: Object.fromEntries(act1.map((m) => [m.id, [done()]])) };
  expect(canStartBlindReplay(missions, finished, "act1")).toBe(true);
  expect(canStartBlindReplay(missions, emptySave(), "act1")).toBe(false);
});

test("a blind run clears the region's work, keeps completions, and gives everything back at the end", () => {
  const ids = blindReplayMissions(missions, "act1").map((m) => m.id);
  const before: SaveData = {
    ...emptySave(),
    completions: Object.fromEntries(ids.map((id) => [id, [done()]])),
    drafts: { [ids[0]]: "my old code", elsewhere: "keep" },
    hintsRevealed: { [ids[0]]: 2 }, submits: { [ids[0]]: 4 },
    missionSupport: { [ids[0]]: "guided" }, solutionsViewed: { [ids[0]]: true },
  };
  const during = reducer(before, { type: "blind-start", region: "act1", missionIds: ids, now: "2026-12-20T10:00:00.000Z" });
  expect(during.drafts).toEqual({ elsewhere: "keep" });
  expect(during.completions).toEqual(before.completions);
  expect(during.currentMission).toBe(ids[0]);

  const reloaded = parseSave(JSON.stringify(during))!;           // tab closed mid-run
  const edited = reducer(reloaded, { type: "edit", missionId: ids[0], code: "blind attempt" });
  const passed = reducer(edited, { type: "submitted", missionId: ids[0], passed: true, support: "challenge", alsoRestores: [], noHelp: true });
  expect(blindProgress(passed)).toEqual({ done: 1, total: ids.length });

  const after = reducer(passed, { type: "blind-end", now: "2026-12-20T10:30:00.000Z" });
  expect(after.drafts).toEqual(before.drafts);
  expect(after.hintsRevealed).toEqual(before.hintsRevealed);
  expect(after.submits).toEqual(before.submits);
  expect(after.missionSupport).toEqual(before.missionSupport);
  expect(after.solutionsViewed).toEqual(before.solutionsViewed);
  expect(after.blindRun).toBeUndefined();
  expect(after.blindHistory).toEqual([{ region: "act1", startedAt: "2026-12-20T10:00:00.000Z", endedAt: "2026-12-20T10:30:00.000Z", total: ids.length, passed: 1, clean: 1 }]);
  expect(after.completions[ids[0]].at(-1)).toMatchObject({ noHelp: true, blind: true });
});

test("a mission in the run shows as unrestored until it is passed blind", () => {
  const ids = blindReplayMissions(missions, "act1").map((m) => m.id);
  const save = reducer({ ...emptySave(), completions: Object.fromEntries(ids.map((id) => [id, [done()]])) },
    { type: "blind-start", region: "act1", missionIds: ids, now: "2026-12-20T10:00:00.000Z" });
  const first = missions.find((m) => m.id === ids[0])!;
  expect(isRestored(save, first.id)).toBe(true);
  expect(shownAsRestored(first, save)).toBe(false);
  expect(isUnlocked(missions, save, missions.indexOf(first))).toBe(true);
});
```

- [ ] **Step 2: Run** `npx vitest run tests/blind-replay.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** the helpers and the two reducer cases as specified. `blind-start` refuses ids that aren't currently restored.

- [ ] **Step 4: Run** `npx vitest run tests/blind-replay.test.ts tests/no-help.test.ts tests/support.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**: `git add src/game tests/blind-replay.test.ts && git commit -m "feat(no-help): blind replay that stashes and restores region work"`

---

### Task 6: Blind replay and stats in the UI, plus docs

**Files:**
- Modify: `src/components/Brief.tsx`:
  - Use `shownAsRestored` instead of `isRestored` for the restored note and Restored text (~89, ~217).
  - Add a start button.
- Modify: `src/components/Game.tsx`: a run banner in the topbar.
- Modify: `src/components/SkillsDialog.tsx`: a no-help section.
- Modify: `docs/LEARNING.md`: add a short "No-help mode and blind replay" section, and correct the stale mission counts it touches.
- Test: `tests/no-help-ui.test.tsx`

**Interfaces:**
- Consumes: `canStartBlindReplay`, `blindReplayMissions`, `blindProgress`, `shownAsRestored`, `noHelpStats`, and the `blind-start` / `blind-end` actions (Tasks 3, 5).

- [ ] **Step 1: Write the failing tests**

```ts
test("a finished region offers a blind replay", () => {
  const save = finishedAct1();   // helper: profile + a completion for every blindReplayMissions(missions, "act1") id
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("Blind replay this region");
});

test("an active run shows progress and a way out", () => {
  const save = reducer(finishedAct1(), { type: "blind-start", region: "act1", missionIds: blindReplayMissions(missions, "act1").map((m) => m.id) });
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toMatch(/Blind replay: Kestrel Ridge · 0\/\d+ passed/);
  expect(html).toContain("End replay");
  expect(html).not.toContain("Replaying replaces your draft");
});

test("Skills shows the no-help pass rate", () => {
  const save = { ...finishedAct1(), noHelpStarted: { a: "2026-12-20T10:00:00.000Z", b: "2026-12-20T10:00:00.000Z" }, completions: { a: [done({ noHelp: true })] } };
  const html = renderToStaticMarkup(
    <SkillsDialog open missions={allMissions} reviews={reviewMissions} save={save} onClose={() => {}} onOpen={() => {}} />,
  );
  expect(html).toContain("No-help practice: 1 of 2 missions passed cleanly");
});
```

- [ ] **Step 2: Run** `npx vitest run tests/no-help-ui.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - **Brief:**
    - When `canStartBlindReplay(missions, save, mission.region)`, show a quiet button, "Blind replay this region". It dispatches `blind-start` with the region's `blindReplayMissions` ids.
    - Under it, add the note: "Replay this region from empty editors with no help. Your progress and saved code come back when you finish."
  - **Game topbar**, while `save.blindRun` is set:
    - Show `Blind replay: <region name> · <done>/<total> passed` and an "End replay" button that dispatches `blind-end`.
    - When `done === total`, the button reads "Finish replay".
    - After `blind-end`, show a one-line status from the newest `blindHistory` entry: "Blind replay finished: <clean> of <total> clean, <passed> passed."
  - **SkillsDialog:**
    - Add a "No-help practice" heading with "No-help practice: <clean> of <started> missions passed cleanly" (from `noHelpStats`).
    - Then list the last five `blindHistory` entries as "<region name>, <date>: <clean>/<total> clean".
  - **Docs:** write the `docs/LEARNING.md` section.

- [ ] **Step 4: Run** `npm run check`. Expected: typecheck clean, all vitest suites PASS.

- [ ] **Step 5: Commit**: `git add src/components docs/LEARNING.md tests/no-help-ui.test.tsx && git commit -m "feat(no-help): blind replay controls, no-help stats and docs"`

---

## Out of scope (v1)

- Blind replay of terminal missions. Their files live in IndexedDB (`src/relay/workspace.ts`), and stashing them is a separate job.
- Persisting the timer across reloads. The timer restarts at 0:00 after a reload, and the recorded `seconds` only covers the current visit.
- Hiding the Concept section entirely. It starts collapsed (`lessonStartsOpen` is false) but stays one click away, like documentation in maintenance calls.
