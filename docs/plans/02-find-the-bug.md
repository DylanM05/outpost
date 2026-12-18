# Find-the-Bug Missions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add inspection missions. The player reads code they didn't write, flags the lines they think are wrong (or declares "no faults"), and then repairs only those lines. The game catches both missed bugs and "fixes" to code that was already correct.

**Architecture:** An inspection mission is a normal `kind: code` mission with an `inspect:` front-matter field and a `## Faults` section, which the parser turns into `Mission.inspection`.
- **Why reuse `code`:** it inherits the runner, checks, hints, XP, content tests and stuck rules, so none of the ~15 `kind === "code"` branches need touching. A new kind would need all of them.
- **Two phases:**
  1. **Inspect.** The code is read-only. Run shows printed output only, without checks. The player flags lines and submits a verdict.
  2. **Repair.** The normal editor. Submit also runs a synthetic "Leave the correct code as it was" check that diffs the player's code against the starter.
- **False positives** are caught twice: as flags on correct lines in the verdict, and as edits outside the fault ranges during repair.

**Tech Stack:** React + TypeScript, CodeMirror 6, Pyodide harness (unchanged), vitest.

**Spec:** [docs/plans/README.md](README.md) (row 2 and "Difficulty ramps → Find-the-bug").

## Global Constraints

- New missions must never re-lock a restored mission. An unrestored inspection mission also never locks the mission after it (Task 3).
- Each mission takes 5–15 minutes. Act I starters are about 5–8 lines.
- **Gentle first appearance:** `inspect-the-charger` explains the flow in its Concept, and has exactly one fault on an obvious line.
- **Ramp, enforced by tests:**
  - Acts I–II (`act1`, `act2`): `inspect: stated`, exactly 1 fault.
  - `act3` through `act5`, including the labs between them: `stated`, 1–3 faults.
  - From `act6` onward: `stated` or `unstated`.
  - Zero-fault missions are allowed only from `act9` onward. The target is about 1 in 5 late inspections, but tests don't enforce the ratio.
- No backend, AI or analytics. Verdicts are scored in TypeScript in the browser.
- Mission format and voice follow `docs/AUTHORING.md`, with plain words. "Fault" is the player-facing word, and "bug" is fine in prose.
- Systems keep 2–4 missions. New missions go at the end of a system that has 3 or fewer.
- Implement with Astra, review the diff with Opus, and don't push without Dylan's OK.

## Review Focus

1. **A player edits a fault line in a way that shifts every later line** (adds a guard, deletes a line). Only real changes outside the fault ranges should count against them, never line shifts. The test goes in Task 2: `ignores shifted lines after an insertion inside a fault`.
2. **Whitespace-only or comment-only edits to correct lines** (reformatting, adding a comment) must not fail "Leave the correct code as it was". Test in Task 2: `ignores blank lines, comments and trailing spaces`.
3. **A save from before this feature** (no `verdicts` field) loads and plays an inspection mission from the Inspect phase. Test in Task 4: `old saves load without verdicts`.
4. **Replay of a finished inspection** returns to the Inspect phase with no flags. Test in Task 4: `replay clears the verdict`.
5. **Zero-fault mission where the player clicks Submit verdict with no flags.** This is the same as "No faults" and must pass. The UI routes both through `scoreVerdict(faults, [])`. Test in Task 2: `no flags on a fault-free change is correct`.

---

### Task 1: Parse inspection missions

**Files:**
- Modify: `src/content/parse.ts` (add `Fault` and `Inspection`, the `Mission.inspection` field, and parsing in `parseMission`'s code branch)
- Test: `tests/inspect-parse.test.ts` (create)

**Interfaces:**
- Produces:
  ```ts
  export interface Fault { from: number; to: number; note: string } // 1-based starter lines, inclusive
  export interface Inspection { stated: boolean; faults: Fault[] }  // faults: [] means a fault-free change
  // Mission gains: inspection: Inspection | null   (null for every non-inspection mission)
  ```
- **Authoring format:** front matter `inspect: stated` or `inspect: unstated`. The section is `## Faults` with one fenced `text` block, one line per fault, either `4: note` or `9-10: note`, or the single word `none`.

- [ ] **Step 1: Write the failing tests** using a small inline mission source built by a `fixture(frontExtra, faultsBlock, starterSections)` helper in the test file.

```ts
test("an inspection mission parses its faults", () => {
  const m = parseMission(fixture("inspect: stated", "2: Subtracts the wrong way round.\n5-6: Resets the total."), "x.md");
  expect(m.kind).toBe("code");
  expect(m.inspection).toEqual({ stated: true, faults: [
    { from: 2, to: 2, note: "Subtracts the wrong way round." },
    { from: 5, to: 6, note: "Resets the total." },
  ]});
});
test("'none' means a fault-free change", () => {
  expect(parseMission(fixture("inspect: unstated", "none"), "x.md").inspection).toEqual({ stated: false, faults: [] });
});
test("ordinary code missions have no inspection", () => {
  expect(parseMission(fixture("", null), "x.md").inspection).toBeNull();
});
test.each([
  ["inspect: maybe", "2: n", /inspect must be stated or unstated/],
  ["inspect: stated", null, /missing "## faults" section/],
  ["inspect: stated", "2", /fault line "2" needs a note/],
  ["inspect: stated", "4-3: n", /fault range 4-3 runs backwards/],
  ["inspect: stated", "2-4: a\n3: b", /faults overlap/],
  ["inspect: stated", "99: n", /fault line 99 is past the end of the starter/],
  ["inspect: stated", "none", /a fault-free change must be unstated/],
])("rejects %s / %s", (front, faults, message) => {
  expect(() => parseMission(fixture(front, faults), "x.md")).toThrow(message);
});
test("inspection missions use one shared starter", () => {
  expect(() => parseMission(fixture("inspect: stated", "2: n", "guided"), "x.md"))
    .toThrow(/inspection missions use a single "## Starter"/);
});
test("## Faults without inspect: is an error", () => {
  expect(() => parseMission(fixture("", "2: n"), "x.md")).toThrow(/"## faults" needs inspect:/);
});
```

- [ ] **Step 2: Run them and confirm they fail.** `npx vitest run tests/inspect-parse.test.ts` should FAIL because `inspection` is undefined.
- [ ] **Step 3: Implement.** In `parseMission`, set `inspection: null` in the predict and terminal branches. In the code branch, read `meta.get("inspect")` and `sections.get("faults")`, and parse lines with `/^(\d+)(?:-(\d+))?:\s*(.+)$/`. Check every range against `shared.split("\n").length` and fail with the messages above. When `inspect` is set, require `optionalCode("starter")` and reject the `starter: guided`, `standard` and `challenge` sections.
- [ ] **Step 4: Run** `npx vitest run tests/inspect-parse.test.ts && npm run check`. Expected: PASS. Existing content still parses, and `inspection` is `null` everywhere.
- [ ] **Step 5: Commit.** `git commit -m "feat(content): parse inspection missions and their faults"`

### Task 2: Score verdicts and detect edits to correct code

**Files:**
- Create: `src/game/inspect.ts`
- Test: `tests/inspect.test.ts`

**Interfaces:**
- Consumes: `Fault` and `Inspection` from Task 1, and `CheckResult` from `src/python/harness.ts`.
- Produces:
  ```ts
  export interface VerdictScore { correct: boolean; found: number; missed: number; falseFlags: number }
  export function scoreVerdict(faults: Fault[], flagged: number[]): VerdictScore
  export function verdictFeedback(inspection: Inspection, score: VerdictScore): string
  export function changedOutsideFaults(starter: string, code: string, faults: Fault[]): number[] // starter line numbers, ascending
  export const LEAVE_CORRECT_LABEL = "Leave the correct code as it was";
  export function leaveCorrectCheck(inspection: Inspection, starter: string, code: string): CheckResult
  ```
- **Rules:**
  - A fault is *found* if at least one flagged line falls inside its range. A *false flag* is a flagged line inside no range. `correct` means `missed === 0 && falseFlags === 0`. An empty `flagged` list is the "No faults" verdict.
  - `changedOutsideFaults` compares normalized lines: drop trailing whitespace, and skip blank lines and comment-only lines (`#`, `//`, `--`). It uses an LCS line diff and reports starter lines that were deleted or modified and that sit outside every fault range. An insertion counts against the player only when it sits more than one line away from every fault range. It is reported as the starter line that follows it, or as the last starter line if the insertion comes at the end.
  - Exact feedback copy:
    - Correct: `"That's it."`
    - `falseFlags > 0`: `` `${n} of your flags ${n === 1 ? "is" : "are"} on code that already works.` ``
    - Otherwise, when stated: `` `You've found ${found} of ${found + missed}.` ``
    - Otherwise, when unstated: `"There's still a fault you haven't flagged."`

- [ ] **Step 1: Write the failing tests.**

```ts
const faults = [{ from: 3, to: 3, note: "a" }, { from: 6, to: 7, note: "b" }];
test("flags inside each range are correct", () => expect(scoreVerdict(faults, [3, 7])).toEqual({ correct: true, found: 2, missed: 0, falseFlags: 0 }));
test("a missed fault", () => expect(scoreVerdict(faults, [3])).toMatchObject({ correct: false, found: 1, missed: 1 }));
test("a flag on correct code", () => expect(scoreVerdict(faults, [1, 3, 6])).toMatchObject({ correct: false, falseFlags: 1 }));
test("no flags on a fault-free change is correct", () => expect(scoreVerdict([], []).correct).toBe(true));
test("any flag on a fault-free change is a false flag", () => expect(scoreVerdict([], [2])).toMatchObject({ correct: false, falseFlags: 1 }));
test("stated feedback gives the count, unstated doesn't", () => {
  expect(verdictFeedback({ stated: true, faults }, scoreVerdict(faults, [3]))).toBe("You've found 1 of 2.");
  expect(verdictFeedback({ stated: false, faults }, scoreVerdict(faults, [3]))).toBe("There's still a fault you haven't flagged.");
  expect(verdictFeedback({ stated: true, faults }, scoreVerdict(faults, [1, 2, 3, 6]))).toBe("2 of your flags are on code that already works.");
});

const starter = "def f(x):\n    a = x\n    b = a - 1\n    return b\n";
const fault = [{ from: 3, to: 3, note: "n" }];
test("editing only the fault line is clean", () => expect(changedOutsideFaults(starter, starter.replace("a - 1", "a + 1"), fault)).toEqual([]));
test("editing a correct line is reported", () => expect(changedOutsideFaults(starter, starter.replace("a = x", "a = x * 2"), fault)).toEqual([2]));
test("ignores shifted lines after an insertion inside a fault", () => {
  expect(changedOutsideFaults(starter, starter.replace("    b = a - 1\n", "    if a < 0:\n        a = 0\n    b = a + 1\n"), fault)).toEqual([]);
});
test("ignores blank lines, comments and trailing spaces", () => {
  expect(changedOutsideFaults(starter, "# mine\n" + starter.replace("a = x", "a = x   ").replace("a - 1", "a + 1") + "\n\n", fault)).toEqual([]);
});
test("an insertion far from any fault is reported at the starter line after it", () => {
  expect(changedOutsideFaults(starter, "x = 1\n" + starter, fault)).toEqual([1]);
});
test("leaveCorrectCheck names the lines", () => {
  const c = leaveCorrectCheck({ stated: true, faults: fault }, starter, starter.replace("a = x", "a = 2"));
  expect(c).toEqual({ label: LEAVE_CORRECT_LABEL, passed: false, hidden: false, detail: "Line 2 already worked. Put it back the way it was." });
});
```

  For more than one line, the detail reads `"Lines 2 and 4 already worked. Put them back the way they were."`, and with three or more, `"Lines 2, 4 and 5 …"`.
- [ ] **Step 2: Run** `npx vitest run tests/inspect.test.ts`. Expected: FAIL because the module isn't found.
- [ ] **Step 3: Implement `src/game/inspect.ts`.** Use a plain O(n·m) LCS over normalized non-skipped lines; starters are small. Keep the original starter line numbers alongside the normalized lines.
- [ ] **Step 4: Run** `npx vitest run tests/inspect.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(game): score inspection verdicts and detect edits to correct code"`

### Task 3: Inspection missions never block the mission after them

**Files:**
- Modify: `src/game/rules.ts` (`isUnlocked`, lines 36–46)
- Test: `tests/support.test.ts` (add next to "a finished mission stays open when a new mission is added before it", line 76)

**Interfaces:**
- Consumes: `Mission.inspection`.
- Behaviour: when `missions[index - 1]` is an unrestored inspection mission, mission `index` is unlocked exactly when mission `index - 1` would be. In other words, apply `isUnlocked(missions, save, index - 1, unlockAll)`. `nextMission` is unchanged, so the route still leads through the inspection.

- [ ] **Step 1: Write the failing test.** Build a 3-mission list in the test: plain `a`, inspection `b` (with `inspection: { stated: true, faults: [...] }`), plain `c`.

```ts
test("an unplayed inspection doesn't lock the mission after it", () => {
  const save = player("standard", { a: [done()] });
  expect(isUnlocked(list, save, 1)).toBe(true);  // b
  expect(isUnlocked(list, save, 2)).toBe(true);  // c, past the unplayed inspection
});
test("a locked inspection still locks what follows", () => {
  expect(isUnlocked(list, player("standard", {}), 2)).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run tests/support.test.ts`. Expected: the first new test FAILS.
- [ ] **Step 3: Implement.** Add the inspection pass-through in `isUnlocked`, after the restored checks and before the same-region rule.
- [ ] **Step 4: Run** `npx vitest run tests/support.test.ts tests/navigation-ui.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(rules): unplayed inspections never lock the next mission"`

### Task 4: Save the verdict

**Files:**
- Modify: `src/game/save.ts` (add `SaveData.verdicts?`, the `verdict` action, the `replay` case around line 265, and tolerant reading in `parseSave`)
- Test: `tests/inspect-save.test.ts` (create)

**Interfaces:**
- Produces:
  ```ts
  // SaveData: verdicts?: Record<string, number[]>   // accepted verdict per mission; absent = Inspect phase
  // Action:  { type: "verdict"; missionId: string; flagged: number[]; correct: boolean }
  ```
- **Reducer rules:**
  - A wrong verdict adds 1 to `submits[missionId]`, so it counts toward hint unlocks, stuck offers and the "clean pass" rule.
  - A correct verdict stores `verdicts[missionId] = flagged` and leaves `submits` alone.
  - `replay` also removes `verdicts[missionId]`.
  - `parseSave` drops a `verdicts` value that isn't a record of integer arrays, rather than rejecting the whole save.

- [ ] **Step 1: Write the failing tests.**

```ts
test("a wrong verdict counts as a submission", () => {
  const s = reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [2], correct: false });
  expect(s.submits.m).toBe(1); expect(s.verdicts?.m).toBeUndefined();
});
test("a right verdict is remembered and isn't a submission", () => {
  const s = reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [3], correct: true });
  expect(s.verdicts?.m).toEqual([3]); expect(s.submits.m).toBeUndefined();
});
test("replay clears the verdict", () => {
  const s = reducer(reducer(emptySave(), { type: "verdict", missionId: "m", flagged: [3], correct: true }), { type: "replay", missionId: "m" });
  expect(s.verdicts?.m).toBeUndefined();
});
test("old saves load without verdicts", () => {
  const raw = JSON.stringify(emptySave()); // has no verdicts key
  expect(parseSave(raw)?.verdicts).toBeUndefined();
});
test("a malformed verdicts field is dropped, not fatal", () => {
  expect(parseSave(JSON.stringify({ ...emptySave(), verdicts: { m: "x" } }))).not.toBeNull();
});
```

- [ ] **Step 2: Run** `npx vitest run tests/inspect-save.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the reducer case and `parseSave` handling. `version` stays `1`.
- [ ] **Step 4: Run** `npx vitest run tests/inspect-save.test.ts tests/rpg-save.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(save): remember inspection verdicts"`

### Task 5: Inspect phase UI and the leave-correct check

**Files:**
- Create: `src/components/InspectPanel.tsx`
- Modify: `src/components/CodeEditor.tsx` (props `flaggedLines?: number[]` and `onToggleLine?(line: number): void`, a line-number gutter click handler, and a line decoration class `cm-flagged`)
- Modify: `src/components/Bench.tsx` (`CodeBench` renders `InspectPanel` while `mission.inspection && !save.verdicts?.[mission.id]`)
- Modify: `src/components/Game.tsx` (`execute`, around lines 383–452):
  - In the Inspect phase, run with `checks = ""` and `hidden = ""`.
  - In the Repair phase, push `leaveCorrectCheck(...)` into `outcome.result.checks` before `setLastRun` and `passedAll`.
  - Add an `onVerdict(flagged: number[])` handler.
- Modify: `src/styles.css` (`.cm-flagged` and `.inspect-panel`)
- Test: `tests/inspect-ui.test.tsx` (create; follow the render helpers in `tests/maintenance-ui.test.tsx`)

**Interfaces:**
- Consumes: `scoreVerdict`, `verdictFeedback` and `leaveCorrectCheck` from Task 2, and the `verdict` action from Task 4.
- Produces:
  ```ts
  export function InspectPanel(props: { mission: Mission; flagged: number[]; feedback: string | null;
    onToggleLine(line: number): void; onRun(): void; onVerdict(flagged: number[]): void }): JSX.Element
  ```
- **What the player sees:**
  - A read-only editor showing `starters.standard`. Clicking a line number toggles a flag.
  - A banner:
    - Stated with one fault: `"There is exactly 1 fault in this change."`
    - Stated with more: `` `There are exactly ${n} faults in this change.` ``
    - Unstated: `"Some changes have no faults. Flag only what's really wrong."`
  - Buttons:
    - **Run**: program output only.
    - **Submit verdict**: disabled when nothing is flagged.
    - **No faults**: submits `[]`, and is shown only when `stated === false`.
  - Feedback appears under the buttons.
- **After a correct verdict:**
  - Show each fault's `note` beside its line, then switch to the normal `CodeBench`.
  - For a fault-free change, dispatch `submitted` with `passed: true` straight away. No repair phase.

- [ ] **Step 1: Write the failing UI tests.**

```tsx
test("starts in Inspect with a read-only editor and the count banner", ...);      // expects "There is exactly 1 fault in this change." and no editable textbox
test("Submit verdict is disabled until a line is flagged", ...);
test("a wrong verdict shows feedback and stays in Inspect", ...);                  // expects "1 of your flags is on code that already works."
test("a right verdict shows the notes and opens the editor", ...);
test("No faults on a fault-free mission restores it", ...);                        // expects the submitted action with passed: true
test("editing a correct line during repair fails the leave-correct check", ...);   // expects a failed check labelled LEAVE_CORRECT_LABEL
```

- [ ] **Step 2: Run** `npx vitest run tests/inspect-ui.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the components and the `Game.tsx` wiring above. Keep `ControlRoomTour` unchanged.
- [ ] **Step 4: Run** `npx vitest run tests/inspect-ui.test.tsx && npm run check`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(ui): inspect phase for find-the-bug missions"`

### Task 6: Content rules for inspections

**Files:**
- Modify: `tests/content.test.ts`. Exclude fault-free inspections from the "starter doesn't already pass" block at line 98, and add an inspection `describe`.

**Interfaces:**
- Consumes: `changedOutsideFaults` (Task 2), `REGIONS`, and `regionMeta` from `src/content/regions.ts`.
- **Rank:** `rank(id) = REGIONS.findIndex(r => r.id === id)`. Ramp rules apply to `track === "python"` regions only.

- [ ] **Step 1: Add the tests.**

```ts
const inspections = missions.filter((m) => m.inspection);
describe.each(inspections)("$id inspection", (m) => {
  test("the solution changes only the fault lines", () =>
    expect(changedOutsideFaults(m.starters.standard, m.solution, m.inspection!.faults)).toEqual([]));
  test("a fault-free change is its own solution and passes", async () => {
    if (m.inspection!.faults.length) return;
    expect(m.solution).toBe(m.starters.standard);
    expect(passedAll(await run(m.language, m.starters.standard, m.checks, m.hiddenChecks, m.setup))).toBe(true);
  });
  test("follows the difficulty ramp", () => {
    if (regionMeta(m.region).track !== "python") return;
    const r = rank(m.region), n = m.inspection!.faults.length;
    if (r <= rank("act2")) { expect(m.inspection!.stated).toBe(true); expect(n).toBe(1); }
    else if (r <= rank("act5")) { expect(m.inspection!.stated).toBe(true); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); }
    if (n === 0) expect(r).toBeGreaterThanOrEqual(rank("act9"));
  });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/content.test.ts`. Expected: PASS. No inspection missions exist yet, so the new block is empty, and the exclusion doesn't change existing results.
- [ ] **Step 3: Commit.** `git commit -m "test(content): ramp and diff rules for inspection missions"`

### Task 7: Authoring guide and the first mission

**Files:**
- Modify: `docs/AUTHORING.md`. Add a fourth bullet under "Three kinds of mission" (and rename the heading to "Kinds of mission"), plus an "Inspection missions" section. It covers the front matter, the `## Faults` format, one shared starter, "the solution may change only fault lines", the ramp table from Global Constraints, and "write the bug so the code looks right at a glance and runs without crashing".
- Create: `src/content/act1/04d-inspect-the-charger.md`

Mission front matter: `id: inspect-the-charger`, `system: Battery bank`, `symbol: equipment`, `scene: tests`, `skills: functions, debugging, reading-code`, `inspect: stated`.

```python
def charge_needed(level, capacity):
    missing = level - capacity
    return missing


print(charge_needed(30, 100))
```

- **Faults:** `2: It subtracts the wrong way round. A cell at 30 of 100 needs 70 more, not -70.`
- **Concept:** a plain explanation of the two phases. Someone else wrote this; read it, click the line number of the line that's wrong, and submit your verdict. Then fix only that line. Run shows what the program prints, so use it.
- **Checks:** `expect` that `charge_needed(30, 100)` is 70 and `charge_needed(0, 50)` is 50.
- **Hidden check:** `charge_needed(100, 100)` is 0.
- **Hints:** 3, gentlest first, ending with "Line 2: `capacity - level`."

- [ ] **Step 1: Write the mission.** Run `npx vitest run tests/content.test.ts -t inspect-the-charger`. Expected: PASS. The buggy starter fails checks, the solution passes, and the diff stays on line 2.
- [ ] **Step 2: Play it** in `npm run dev`: flag line 1 (see feedback), then flag line 2, fix it, and submit. Expected: restored, with Battery bank lit.
- [ ] **Step 3: Commit.** `git commit -m "content: first find-the-bug mission and authoring guide"`

### Task 8: The rest of the Act I–II missions

**Files:** create these five files. All use `inspect: stated` and exactly one fault, and each mission's Objective says what the code is meant to do.

| File | id | System, symbol | Skills | The fault (line: note) |
|---|---|---|---|---|
| `act1/05d-inspect-the-interlock.md` | `inspect-the-interlock` | Power router, `controller` | conditionals, debugging, reading-code | `pump_safe(pressure)`, objective "unsafe at 120 or above, or below 20". Line 2 `if pressure > 120:` → `2: At exactly 120 the pump should shut off, so this needs >=.` |
| `act1/07d-inspect-the-pump-log.md` | `inspect-the-pump-log` | Reservoir, `equipment` | loops, debugging, reading-code | `total_flow(readings)` with `total = 0` inside the `for`. Starter lines 2–3 (`for…` / `total = 0`) → `2-3: The total starts again at 0 on every reading, so only the last one counts.` |
| `act1/08c-inspect-the-return-route.md` | `inspect-the-return-route` | Drone pad, `equipment` | loops, conditionals, debugging | `first_low_battery(levels, limit)` with `return -1` indented inside the loop (line 5) → `5: return -1 is inside the loop, so it gives up after checking only the first drone.` |
| `act1/12d-inspect-the-tally.md` | `inspect-the-tally` | Weather sensors, `instrument` | dictionaries, debugging, reading-code | `count_conditions(reports)` where the "already seen" branch does `counts[condition] = 1` (line 5) → `5: A repeat should add one, not reset the count to 1.` |
| `act2/02d-inspect-the-lookup.md` | `inspect-the-lookup` | Map archive, `equipment` | searching, debugging, reading-code | `find_marker(codes, target)` binary search with `while low < high:` (line 4) → `4: With <, a one-item range is never checked, so find_marker([5], 5) returns -1.` |

- Each needs checks that fail on the starter, including the boundary the fault breaks: 120; a list of 3 readings; a low drone at index 2; a condition seen 3 times; `[5]` and the last item.
- Each needs a hidden check for an empty or edge input.
- Hints go gentlest first, and the last hint names the line.
- Starters run without crashing, and none loops forever (Run in the Inspect phase has the 5-second limit, but don't rely on it).

- [ ] **Step 1: Write the five missions.** Run `npx vitest run tests/content.test.ts -t inspect-`. Expected: PASS on all six inspection missions.
- [ ] **Step 2: Run** `npm run check`. Expected: PASS. The system-size and assessment tests still pass; Act I still ends with `restart-outpost`.
- [ ] **Step 3: Commit.** `git commit -m "content: find-the-bug missions through Acts I and II"`

### Task 9: Blind review in Act IX and the first fault-free change

**Files:**
- Create: `src/content/act9/02d-blind-review.md`. Front matter: `id: blind-review`, `system: Review bench`, `symbol: controller`, `skills: debugging, reading-code`, `inspect: unstated`. Briefing: it's the blind sibling of `review-the-pr`, so this time nobody tells you what's wrong. `review-the-pr` stays as it is.
- Create: `src/content/act10/01d-inspect-the-mask-patch.md`. Front matter: `id: inspect-the-mask-patch`, `system: Byte decoder`, `symbol: instrument`, `skills: encoding, reading-code`, `inspect: unstated`, faults `none`.

Blind-review starter (two faults, two correct-but-odd-looking functions):

```python
def latest(readings):
    return sorted(readings, key=lambda r: r["at"])[-1]


def dedupe(ids):
    return list(dict.fromkeys(ids))


def windows(values, size):
    return [values[i:i + size] for i in range(len(values) - size)]


def can_open_vault(user):
    return user.get("role") == "admin" or user.get("verified")
```

- **Faults:**
  - `10: Misses the last window. range needs len(values) - size + 1.`
  - `14: Any verified user gets in. Being verified isn't the same as being an admin.`
- **Checks** cover `windows([1,2,3], 2) == [[1,2],[2,3]]`, and that a verified non-admin is refused. They also check the correct functions keep their behaviour: `dedupe` keeps order, and `latest` picks the newest `at`.
- **Mask-patch starter:** `low_nibble(b)` returns `b & 0x0F`, `high_nibble(b)` returns `(b >> 4) & 0x0F`, and `set_flag(b, bit)` returns `b | (1 << bit)`. All are correct.
  - The Briefing makes it plausible that something is off: a teammate "isn't sure about the shift".
  - The Restored text praises leaving correct code alone.
  - Checks pass on the starter.

- [ ] **Step 1: Write both missions.** Run `npx vitest run tests/content.test.ts -t "blind-review|inspect-the-mask-patch"`. Expected: PASS. The fault-free test confirms solution === starter and that the starter passes.
- [ ] **Step 2: Play the fault-free mission.** Click **No faults**. Expected: restored immediately. Then replay it and flag line 2. Expected: "1 of your flags is on code that already works."
- [ ] **Step 3: Run** `npm run check`. Expected: PASS.
- [ ] **Step 4: Commit.** `git commit -m "content: blind review and a fault-free change"`
