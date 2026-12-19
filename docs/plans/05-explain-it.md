# Explain It Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After an independent mission passes, offer an optional "Explain it" prompt. The player can write an explanation in their own words, then picks the best of 3–4 explanations. Each wrong option is a common misconception and says why it's wrong. Everything is checked and stored in the browser.

**Architecture:** A new optional `## Explain` section in mission markdown is parsed into `mission.explain`, and the parser rejects malformed prompts. A small pure state machine in `src/game/explain.ts` drives a presentational `ExplainIt` component. The component renders inside `RestoredBanner`, after the Next button, so it can never block progress. A finished prompt is saved as `save.explanations[missionId]`, which is optional, validated in `parseSave`, and kept across replays.

**Tech Stack:** TypeScript, React, Vitest (`renderToStaticMarkup` for UI tests; there is no DOM testing library in this repo).

**Spec:** [docs/plans/README.md](README.md), row 5 and "Difficulty ramps". This plan also relies on Dylan's 2026-12-18 decision: no backend, so the prompt uses set options plus an optional free-text box that the player self-marks against a model answer.

## Global Constraints

- **Optional and never blocking:** the Next/Back button renders before the prompt and works without touching it. Answering changes no completion, review, skill, XP or unlock state.
- **No backend, no AI calls, no analytics.** Grading compares the chosen option index locally, and nothing leaves the browser.
- **Placement:** only on `assessment: true` missions, which are the region finales and independent missions.
- **Prompt shape:**
  - 3 or 4 options, exactly one marked `(correct)`.
  - Every wrong option has a `Why not:` line; the correct one has none.
  - A `Model answer:` paragraph is required.
- **Free text:** optional, shown before the options, trimmed, and stored only if non-empty.
- **Self-mark values:** `"matched" | "partly" | "missed"`, labelled "I said that", "Partly", "I missed it".
- **Saves:** `SaveData.version` stays `1`, and `explanations` is optional. Old saves load unchanged. Malformed `explanations` in a backup make `parseSave` return `null`, the same as the other fields.
- **Gentle first appearance:** the first time a player sees any prompt (`save.explanations` empty), show the one-line intro: "Optional. Choosing the best explanation helps the idea stick. It never affects your progress."
- **Copy and voice:** follow `docs/AUTHORING.md`, use no jargon that hasn't been taught yet, and use backticks for code.

## Review Focus

1. **An old save with no `explanations` key** should load, and the restored banner should show the prompt with the intro. Test: Task 2 `old saves without explanations load`.
2. **A backup with a malformed `explanations` entry** (choice is not a number, unknown selfMark) should be rejected, like other corrupt fields. Test: Task 2 `malformed explanation records are rejected`.
3. **Replaying a mission** should keep its explanation. Replay clears drafts and hints only. Test: Task 2 `replay keeps the explanation`.
4. **Option text containing backticks** should render as code, not as literal backticks. Test: Task 3 `options render markdown`.
5. **Terminal finales** (Acts III, IV, V) should show the prompt too, not just code missions. Test: Task 4 `terminal bench forwards the prompt` (static render of `RestoredBanner` with children, plus the prop pass-through in `TerminalBench`).

---

## File Structure

- Create `src/content/explain.ts`: the `Explain` types and `parseExplain(section, fail)`. Parsing only.
- Modify `src/content/parse.ts`: add `explain?: Explain` to `Mission`, and call `parseExplain` when the `explain` section exists.
- Create `src/game/explain.ts`: `ExplainRecord`, `SelfMark`, `isExplainRecord`, the `ExplainStep` state machine and `explainStep`.
- Modify `src/game/save.ts`: the `explanations` field, the `explain` action, and `parseSave` validation.
- Create `src/components/ExplainIt.tsx`: the presentational component.
- Modify `src/components/Results.tsx` (`RestoredBanner` gets `children`), `src/components/Bench.tsx` (`BenchProps.afterRestored`, passed to both `RestoredBanner` uses), `src/components/TerminalBench.tsx` (passes it on) and `src/components/Game.tsx` (builds `<ExplainIt>`).
- Create `tests/explain.test.ts` (parser and save) and `tests/explain-ui.test.tsx` (state machine and rendering).
- Modify six mission files (Task 5), `tests/content.test.ts` and `docs/AUTHORING.md`.

---

### Task 1: Parse the `## Explain` section

**Files:**
- Create: `src/content/explain.ts`
- Modify: `src/content/parse.ts` (the `Mission` interface at lines 22–61, and `common` at lines 155–173)
- Test: `tests/explain.test.ts`

**Interfaces:**
- Produces:
  - `interface ExplainOption { text: string; correct: boolean; whyNot: string }`, where `whyNot` is `""` on the correct option.
  - `interface Explain { question: string; model: string; options: ExplainOption[] }`
  - `parseExplain(section: string, fail: (message: string) => never): Explain`
  - `Mission.explain?: Explain`

**Authoring format** (copy this into AUTHORING.md in Task 5):

```markdown
## Explain

What happens if you delete the `if system in errors` check?

Model answer: The first error for each system raises a `KeyError`...

1. Every count starts from 0 automatically.
   Why not: A plain dictionary has no default value.
2. (correct) The first error for each system raises a `KeyError`.
3. ...
   Why not: ...
```

**Parsing rules:**
- `question` is the text before the line starting `Model answer:`.
- `model` is the text after `Model answer:` up to the first `^\d+\. ` line.
- Each numbered item is an option. A leading `(correct) ` is stripped and sets `correct`. An indented line starting `Why not:` becomes `whyNot`, with the prefix and whitespace trimmed.

- [ ] **Step 1: Write the failing tests** in `tests/explain.test.ts`, using a `mission(explain: string)` helper that wraps a minimal assessment code mission. Follow the helper style in `tests/guided-repair.test.ts`.

```ts
test("an explain section parses into a question, model answer and options", () => {
  const m = mission(VALID); // VALID: question, model answer, 4 options, correct = 2nd
  expect(m.explain?.question).toBe("What happens if you delete the `if system in errors` check?");
  expect(m.explain?.model).toMatch(/^The first error/);
  expect(m.explain?.options.map((o) => o.correct)).toEqual([false, true, false, false]);
  expect(m.explain?.options[0].whyNot).toBe("A plain dictionary has no default value.");
  expect(m.explain?.options[1]).toEqual({ text: "The first error for each system raises a `KeyError`.", correct: true, whyNot: "" });
});

test("missions without an explain section have no prompt", () => {
  expect(mission(null).explain).toBeUndefined();
});

test.each([
  ["no model answer", /needs a "Model answer:"/],
  ["two correct options", /exactly one \(correct\) option/],
  ["no correct option", /exactly one \(correct\) option/],
  ["a wrong option without Why not", /option 3 needs a "Why not:" line/],
  ["a correct option with Why not", /the correct option can't have "Why not:"/],
  ["two options", /3 or 4 options/],
  ["five options", /3 or 4 options/],
  ["no question", /needs a question before "Model answer:"/],
])("an explain section with %s fails to load", (label, error) => {
  expect(() => mission(BROKEN[label])).toThrow(error);
});
```

`BROKEN` is a record of section texts keyed by those labels.

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npx vitest run tests/explain.test.ts`
Expected: FAIL. `explain` is undefined, and nothing throws.

- [ ] **Step 3: Implement `parseExplain`** in `src/content/explain.ts`. Error messages must match the regexes above. In `parse.ts`, add `explain: sections.has("explain") ? parseExplain(sections.get("explain")!, fail) : undefined` to `common`, and import the type.

- [ ] **Step 4: Run the tests and the typecheck**

Run: `npx vitest run tests/explain.test.ts && npx tsc --noEmit`
Expected: PASS, with no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/content/explain.ts src/content/parse.ts tests/explain.test.ts
git commit -m "feat(explain): parse optional Explain sections in missions"
```

---

### Task 2: Save explanation records

**Files:**
- Create: `src/game/explain.ts` (record types and validator only, for now)
- Modify: `src/game/save.ts` (`SaveData` at lines 63–83, the `Action` union, `reducer`, and `parseSave` after the notebook block at lines 360–365)
- Test: `tests/explain.test.ts`

**Interfaces:**
- Consumes: nothing from Task 1.
- Produces:
  - `type SelfMark = "matched" | "partly" | "missed"`
  - `interface ExplainRecord { choice: number; correct: boolean; written?: string; selfMark?: SelfMark; at: string }`, where `choice` is a 0-based option index and `at` is an ISO date.
  - `isExplainRecord(value: unknown): boolean`
  - `SaveData.explanations?: Record<string, ExplainRecord>`
  - Action `{ type: "explain"; missionId: string; record: ExplainRecord }`

- [ ] **Step 1: Write the failing tests**

```ts
const record: ExplainRecord = { choice: 1, correct: true, written: "it crashes", selfMark: "partly", at: "2026-12-18T12:00:00.000Z" };

test("old saves without explanations load", () => {
  const legacy = { ...emptySave() } as Record<string, unknown>;
  delete legacy.explanations;
  expect(parseSave(JSON.stringify(legacy))).not.toBeNull();
});

test("an explanation is saved without touching progress", () => {
  const before = emptySave();
  const after = reducer(before, { type: "explain", missionId: "restart-outpost", record });
  expect(after.explanations).toEqual({ "restart-outpost": record });
  expect(after.completions).toBe(before.completions);
  expect(after.reviews).toBe(before.reviews);
  expect(after.rpg).toBe(before.rpg);
});

test("replay keeps the explanation and a backup round-trips it", () => {
  const saved = reducer(emptySave(), { type: "explain", missionId: "restart-outpost", record });
  const replayed = reducer(saved, { type: "replay", missionId: "restart-outpost" });
  expect(parseSave(JSON.stringify(replayed))?.explanations?.["restart-outpost"]).toEqual(record);
});

test("malformed explanation records are rejected", () => {
  for (const bad of [
    { x: { ...record, choice: "1" } }, { x: { ...record, correct: "yes" } },
    { x: { ...record, selfMark: "great" } }, { x: { ...record, at: "tomorrow" } },
    { x: { ...record, written: 5 } }, [record],
  ]) expect(parseSave(JSON.stringify({ ...emptySave(), explanations: bad }))).toBeNull();
});
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npx vitest run tests/explain.test.ts`
Expected: the new tests FAIL. The unknown action is ignored, so `explanations` is undefined.

- [ ] **Step 3: Implement the save changes**
  - Add the types and `isExplainRecord` to `src/game/explain.ts`. `choice` must be a non-negative integer; `written` and `selfMark` are optional; `at` must parse with `Date.parse`.
  - Add `case "explain"` to the reducer: `{ ...save, explanations: { ...(save.explanations ?? {}), [missionId]: record } }`.
  - In `parseSave`, reject the save unless `explanations` is undefined or a plain object whose values all pass `isExplainRecord`.
  - Don't change `replay`.

- [ ] **Step 4: Run the tests and confirm the existing save tests still pass**

Run: `npx vitest run tests/explain.test.ts tests/notebook.test.ts tests/confidence.test.tsx tests/rpg-save.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/game/explain.ts src/game/save.ts tests/explain.test.ts
git commit -m "feat(explain): store explanation records in the local save"
```

---

### Task 3: The ExplainIt component and its steps

**Files:**
- Modify: `src/game/explain.ts` (add the state machine)
- Create: `src/components/ExplainIt.tsx`
- Test: `tests/explain-ui.test.tsx`

**Interfaces:**
- Consumes: `Explain` (Task 1), and `ExplainRecord`, `SelfMark` (Task 2).
- Produces:
  - `type ExplainStep = { at: "write"; written: string } | { at: "choose"; written: string; choice: number | null } | { at: "checked"; written: string; choice: number; correct: boolean; selfMark?: SelfMark }`
  - `type ExplainEvent = { type: "type"; text: string } | { type: "show-choices" } | { type: "pick"; choice: number } | { type: "check"; explain: Explain } | { type: "self-mark"; mark: SelfMark } | { type: "try-again" }`
  - `initialStep(record?: ExplainRecord): ExplainStep`, which returns `"checked"` built from the record when one exists, otherwise `{ at: "write", written: "" }`.
  - `explainStep(step: ExplainStep, event: ExplainEvent): ExplainStep`
  - `recordFor(step: ExplainStep & { at: "checked" }, now: string): ExplainRecord`, which trims `written` and omits it when empty.
  - `ExplainIt(props: { explain: Explain; record?: ExplainRecord; firstTime: boolean; onSave(record: ExplainRecord): void })`

**Behaviour:**
- **Write step:** shows the question as a `<legend>`, a textarea labelled "In your own words (optional)", and a "Show choices" button.
- **Choose step:**
  - Shows a radio group of the options, rendered with `Markdown`, in authored order.
  - "Check" is disabled until an option is picked.
  - On check, the step moves to `checked` and `onSave(recordFor(...))` is called.
- **Checked step:**
  - Shows "Right." or "Not quite.", plus the picked option's `whyNot` when it's wrong.
  - Always shows the correct option and the model answer.
  - If `written` is non-empty, shows it beside the model answer with the three self-mark buttons. Choosing one calls `onSave` again with `selfMark` set.
  - "Try again" returns to `choose`, keeping `written`.
- **Wrapper:** a `<details className="explain-it">` with summary "Explain it (optional)". It's open when there's no `record`. The intro line shows only when `firstTime`.

- [ ] **Step 1: Write the failing tests**

```ts
test("the steps go write → choose → checked, and try again keeps the writing", () => {
  let s = initialStep();
  s = explainStep(s, { type: "type", text: "  it crashes " });
  s = explainStep(s, { type: "show-choices" });
  expect(explainStep(s, { type: "check", explain: EXPLAIN })).toEqual(s); // nothing picked yet
  s = explainStep(explainStep(s, { type: "pick", choice: 0 }), { type: "check", explain: EXPLAIN });
  expect(s).toMatchObject({ at: "checked", choice: 0, correct: false });
  expect(recordFor(s as never, "2026-12-18T00:00:00.000Z")).toEqual({ choice: 0, correct: false, written: "it crashes", at: "2026-12-18T00:00:00.000Z" });
  expect(explainStep(s, { type: "try-again" })).toEqual({ at: "choose", written: "  it crashes ", choice: null });
});

test("an empty answer is not stored", () => {
  const s = { at: "checked", written: "   ", choice: 1, correct: true } as const;
  expect(recordFor(s, "2026-12-18T00:00:00.000Z")).not.toHaveProperty("written");
});

test("first time, the prompt is open and explains that it's optional", () => {
  const html = renderToStaticMarkup(<ExplainIt explain={EXPLAIN} firstTime onSave={() => {}} />);
  expect(html).toContain("<details class=\"explain-it\" open=\"\">");
  expect(html).toContain("It never affects your progress.");
  expect(html).toContain("In your own words (optional)");
});

test("a saved answer shows closed, with the model answer and the picked option's reason", () => {
  const html = renderToStaticMarkup(<ExplainIt explain={EXPLAIN} record={{ choice: 0, correct: false, at: "2026-12-18T00:00:00.000Z" }} firstTime={false} onSave={() => {}} />);
  expect(html).not.toContain("open=\"\"");
  expect(html).toContain("Not quite.");
  expect(html).toContain(EXPLAIN.options[0].whyNot);
  expect(html).toContain("Model answer");
});

test("options render markdown", () => {
  const html = renderToStaticMarkup(<ExplainIt explain={EXPLAIN} record={{ choice: 1, correct: true, at: "2026-12-18T00:00:00.000Z" }} firstTime={false} onSave={() => {}} />);
  expect(html).toContain("<code>KeyError</code>");
});
```

`EXPLAIN` is a fixture with 3 options. The correct one is index 1, and its text contains `` `KeyError` ``.

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npx vitest run tests/explain-ui.test.tsx`
Expected: FAIL, because the modules don't exist yet.

- [ ] **Step 3: Implement** `initialStep`, `explainStep` and `recordFor` in `src/game/explain.ts`, then `ExplainIt.tsx`.
  - Use `useState(() => initialStep(record))`, and dispatch `explainStep` on events.
  - Call `onSave` in the check and self-mark handlers with `new Date().toISOString()`.
  - Add minimal styles for `.explain-it` to `src/styles.css`, reusing the look of `.restored-note`.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `npx vitest run tests/explain-ui.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/game/explain.ts src/components/ExplainIt.tsx src/styles.css tests/explain-ui.test.tsx
git commit -m "feat(explain): optional Explain it prompt with self-marking"
```

---

### Task 4: Show the prompt after a finale passes

**Files:**
- Modify: `src/components/Results.tsx:24-103` (`RestoredBanner` accepts `children?: ReactNode` and renders it after the next button / end text, inside `.restored-box`)
- Modify: `src/components/Bench.tsx` (`BenchProps.afterRestored?: ReactNode`, passed as children at both `<RestoredBanner>` uses, around lines 305 and 361)
- Modify: `src/components/TerminalBench.tsx:161` (passes `props.afterRestored` through)
- Modify: `src/components/Game.tsx:737` (on `<Bench>`, set `afterRestored={mission.explain && <ExplainIt key={mission.id} explain={mission.explain} record={save.explanations?.[mission.id]} firstTime={!save.explanations || Object.keys(save.explanations).length === 0} onSave={(record) => dispatch({ type: "explain", missionId: mission.id, record })} />}`)
- Test: `tests/explain-ui.test.tsx`

**Interfaces:**
- Consumes: `ExplainIt` (Task 3) and the `explain` action (Task 2).
- Produces: `RestoredBanner` `children`, and `BenchProps.afterRestored`.

- [ ] **Step 1: Write the failing tests**

```ts
test("the prompt comes after the next-mission button, so it never blocks", () => {
  const html = renderToStaticMarkup(
    <RestoredBanner mission={FINALE} systemOnline next={NEXT} onOpen={() => {}}>
      <ExplainIt explain={EXPLAIN} firstTime onSave={() => {}} />
    </RestoredBanner>,
  );
  expect(html.indexOf("Next mission")).toBeGreaterThan(-1);
  expect(html.indexOf("Next mission")).toBeLessThan(html.indexOf("explain-it"));
});

test("terminal bench forwards the prompt", () => {
  const source = readFileSync("src/components/TerminalBench.tsx", "utf8");
  expect(source).toMatch(/<RestoredBanner[\s\S]*?>\s*\{props\.afterRestored\}/);
});
```

`FINALE` is the parsed `restart-outpost` mission from `src/content`, and `NEXT` is any other mission.

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npx vitest run tests/explain-ui.test.tsx`
Expected: FAIL. `RestoredBanner` ignores children, and `TerminalBench` doesn't pass the prop.

- [ ] **Step 3: Implement the wiring** as listed under Files.

- [ ] **Step 4: Run the full check**

Run: `npm run check`
Expected: the typecheck passes and every Vitest suite passes.

- [ ] **Step 5: Commit**

```bash
git add src/components/Results.tsx src/components/Bench.tsx src/components/TerminalBench.tsx src/components/Game.tsx tests/explain-ui.test.tsx
git commit -m "feat(explain): show Explain it after independent missions pass"
```

---

### Task 5: The first six prompts, content tests and the authoring guide

**Files:**
- Modify (append `## Explain` after `## Restored`):
  - `src/content/act1/13a-restart-outpost.md`
  - `src/content/act2/09a-plan-the-survey.md`
  - `src/content/act3/13a-bring-the-line-online.md`
  - `src/content/act41/06a-field-report.md`
  - `src/content/act4/18a-recover-the-archive.md`
  - `src/content/act5/12a-extend-the-fleet.md`
- Modify: `tests/content.test.ts`
- Modify: `docs/AUTHORING.md`:
  - Add `## Explain  optional; only on assessment missions` to the section list at about line 45.
  - Add a new subsection, "Explain prompts", covering: the format from Task 1, the ramp (early prompts ask *what* the code does, later ones ask *why* it's correct or fast enough, and a new domain such as the terminal starts again at *what*), "wrong options are misconceptions a learner really has, each with a one-sentence Why not", and "vary which position is correct".

**Interfaces:**
- Consumes: the `## Explain` format (Task 1).

**The prompts.** These are exact copy, in Python-track order. Each line gives the mission, its question type, the question, the model answer, and the options in order with the correct one marked ✓. Each wrong option's text comes first, then its `Why not:` line.

**1. `restart-outpost` (what).** *What happens if you delete the `if system in errors` check and always run `errors[system] += 1`?*
- **Model:** The first error for each system raises a `KeyError`. `errors` has no count for that system yet, so there's nothing to add 1 to. The check creates the count the first time.
- **Options:**
  1. "Every count starts from 0 automatically, so nothing changes." *Why not:* A plain dictionary has no default value. `collections.Counter` works that way, but `{}` doesn't.
  2. ✓ "The first error for each system raises a `KeyError`."
  3. "Each system's count is reset to 1 every time it logs an error." *Why not:* That's what `errors[system] = 1` on its own would do. `+= 1` reads the old count first, and that read is what fails.
  4. "Systems that only logged `WARN` lines appear in the result." *Why not:* The `if level == "ERROR"` check still skips those lines before they reach the dictionary.

**2. `plan-the-survey` (why correct).** *Why does `leg` always return the shortest number of moves, not just some route?*
- **Model:** Breadth-first search takes squares from the queue in order of distance: every square 1 move away, then every square 2 moves away, and so on. So the first time it reaches the goal, no shorter route exists, because it would have been found earlier.
- **Options:**
  1. "`distance` remembers visited squares, so the drone never goes in circles." *Why not:* That stops endless loops, but a depth-first search that marks squares the same way can still reach the goal by a long detour first.
  2. "`deque` is faster than a list." *Why not:* That's about speed. A slow list would give an answer just as short.
  3. ✓ "It explores squares in order of distance from the start, so the first route to reach the goal is a shortest one."
  4. "It tries every possible route and keeps the shortest." *Why not:* It never compares routes. Trying every route would blow the read budget on a 40 by 40 map.

**3. `bring-the-line-online` (what, a new domain).** *What does the `-h` in `grep -h FAULT relay6/logs/*.log` change?*
- **Model:** When `grep` searches several files, it starts each match with the file name. `-h` leaves the names out, so the report holds only the log lines themselves.
- **Options:**
  1. ✓ "It leaves the file name off the start of each matching line."
  2. "It shows `grep`'s help instead of searching." *Why not:* That's `--help`. For `grep`, `-h` means `--no-filename`. Many tools use `-h` for help, so check `--help` before guessing.
  3. "It ignores upper and lower case." *Why not:* That's `-i`, and it would let lines saying `fault` into the report.
  4. "It also searches folders inside `logs`." *Why not:* That's `-r`. Here the `*.log` pattern already names every file.

**4. `logbook-field-report` (why).** *The letters are sorted with `key=lambda key: (-counts[key], key)`. Why the minus sign?*
- **Model:** `sorted` puts smaller keys first. Negating the count turns the biggest count into the smallest key, so the most frequent letters come first. The letter itself isn't negated, so ties still go A to Z.
- **Options:**
  1. "It sorts the letters Z to A." *Why not:* Only the count is negated. The letter, the second part of the key, still sorts A to Z for ties.
  2. "It drops letters that appeared zero times." *Why not:* Letters that never appear are never added to `counts`.
  3. "It does the same as `reverse=True`." *Why not:* `reverse=True` flips the whole key, so ties would come out Z to A. The minus sign flips only the count.
  4. ✓ "It puts the highest counts first while ties stay in alphabetical order."

**5. `recover-the-archive` (why).** *Why restore the two files from `693bedc~1` in a new commit, instead of `git reset --hard 693bedc~1` and pushing?*
- **Model:** The archive must keep every commit it has. `reset --hard` moves the branch back and drops the commits after the bad one, so the push would be rejected or would rewrite shared history. Restoring the files and committing adds the fix on top, and nothing is lost.
- **Options:**
  1. "`reset --hard` can't go back more than one commit." *Why not:* It can go back to any commit. That's the problem: it would throw away the later commits too.
  2. "`restore` is faster on big repositories." *Why not:* Speed isn't the issue. The objective is about keeping history.
  3. ✓ "A new commit adds the fix on top and keeps every existing commit, so the push is a normal one."
  4. "`~1` only works with `restore`." *Why not:* `693bedc~1` means "the commit before `693bedc`" in any Git command, `reset` included.

**6. `extend-the-fleet` (why correct).** *Why does `test_dispatch_skips_rescue_drones` give the rescue drone the longest range?*
- **Model:** `dispatch` sends the drone with the longest range that can make the trip. If the rescue drone has the longest range, a `dispatch` that forgot to skip it would send it, and the test fails. With a shorter range, the broken `dispatch` would send another drone anyway, and the test would pass with the bug still there.
- **Options:**
  1. "Rescue drones must always have the longest range." *Why not:* No rule says so. The range is chosen to set up the test.
  2. "It makes the test run faster." *Why not:* Range doesn't change how long the test takes; it changes what the test can catch.
  3. "`dispatch` crashes when no drone can make the trip." *Why not:* `dispatch` returns `None` then, and the test isn't about that case.
  4. ✓ "It's the only setup where a `dispatch` that forgot to skip rescue drones would pick one, so the test can actually fail."

- [ ] **Step 1: Write the failing content tests** in `tests/content.test.ts`:

```ts
const prompted = allMissions.filter((m) => m.explain);

test("the first explain prompts are in place", () => {
  expect(prompted.map((m) => m.id)).toEqual(expect.arrayContaining(
    ["restart-outpost", "plan-the-survey", "bring-the-line-online", "logbook-field-report", "recover-the-archive", "extend-the-fleet"]));
});

describe.each(prompted.map((m) => [m.id, m] as const))("explain prompt in %s", (_, m) => {
  test("it's on an independent mission", () => expect(m.assessment).toBe(true));
  test("exactly one option is correct, and every wrong one says why", () => {
    expect(m.explain!.options.filter((o) => o.correct)).toHaveLength(1);
    for (const o of m.explain!.options) {
      if (o.correct) expect(o.whyNot).toBe("");
      else expect(o.whyNot).not.toBe("");
    }
  });
  test("options are distinct", () => expect(new Set(m.explain!.options.map((o) => o.text)).size).toBe(m.explain!.options.length));
});

test("the correct option isn't always in the same position", () => {
  expect(new Set(prompted.map((m) => m.explain!.options.findIndex((o) => o.correct))).size).toBeGreaterThan(1);
});
```


- [ ] **Step 2: Run the tests to confirm they fail**

Run: `npx vitest run tests/content.test.ts -t "explain"`
Expected: FAIL on "the first explain prompts are in place".

- [ ] **Step 3: Add the six `## Explain` sections** exactly as written above, and update `docs/AUTHORING.md`.

- [ ] **Step 4: Run the full check**

Run: `npm run check`
Expected: PASS, including every existing content test.

- [ ] **Step 5: Playtest by hand** with `npm run dev`:
  - Turn on debug unlock, and pass `restart-outpost` with the reference solution.
  - Confirm the prompt appears under "Next mission", open, with the intro.
  - Write an answer, pick a wrong option, and see its Why not and the model answer.
  - Self-mark, reload, and see the saved result, closed.
  - Click Next without answering on `plan-the-survey`, and confirm progress is unaffected.
  - Repeat the pass on `bring-the-line-online` to cover the terminal path.

- [ ] **Step 6: Commit**

```bash
git add src/content tests/content.test.ts docs/AUTHORING.md
git commit -m "content(explain): first six Explain it prompts, Acts I–V"
```
