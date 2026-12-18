# Test-Writing Missions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a browser mission format where the player writes `assert` lines against working code they didn't write, and passes only when those tests also fail on each hidden broken version. Seed it with two Act I missions and three Act II missions, then point Act V's pytest missions back at it.

**Architecture:** A test mission is an ordinary `code` mission with `## Setup` set to `python-tests` and a new `## Subject` section holding the working code. In that mode, `run_mission` loads the subject, runs the player's file against it under a step limit, and exposes `caught(n, old, new, hint)` to checks. `caught` swaps one piece of text in the subject for a broken version and reruns the player's tests. This is the browser twin of the relay's `mutant(folder, path, old, new)` in `src/relay/checks.ts:615`. The subject is shown read-only in the brief, so the player always sees exactly what they're testing.

**Tech Stack:** Python harness inside Pyodide (`src/python/harness.ts`), TypeScript/React UI, vitest content tests.

**Spec:** `docs/plans/README.md` (row 3 and "Difficulty ramps → Test-writing").

## Global Constraints

- Never re-lock progress: no mission a player has restored becomes locked, and existing saves load unchanged.
- A typical mission takes 5–15 minutes, and nothing needs more than 30 minutes.
- Gentle first appearance: the first test mission explains `assert`, gives a Guided starter, and has one **visible** broken version.
- No backend, no AI calls, no analytics. Everything runs in the Pyodide worker.
- Every new mission passes `tests/content.test.ts`: the solution passes all checks, including hidden ones, and every starter fails.
- Follow `docs/AUTHORING.md` voice: plain words, and no jargon the player hasn't been taught. Say "broken version", never "mutant", in player-facing text.
- Ramp: Act I uses one broken version per mission. Act II uses three, each built around an edge case (empty list, ends of the range, ties, original left unchanged). Act V hands off to the existing pytest missions.
- Feedback never shows a broken version's code. It names the version number and gives an authored hint about the *behaviour* it gets wrong.
- Build workflow: Astra implements and Opus reviews the diff. Don't push or merge without Dylan's OK.

## Review Focus

1. **A test that fails on the working code.** The player should get a clear "this test failed on the working code" error on their own line, and no broken-version checks should run. Test: `tests/harness.test.ts` "a failing assert on the working code is the player's error" (Task 1).
2. **An infinite loop in the player's tests** (`while True: pass`) must report "ran too long" within the run, not as a worker timeout or a frozen page. Test: "a test file that never finishes is stopped by the step limit" (Task 1).
3. **Trivial tests** (`assert True`, or no `assert` at all) must fail the built-in checks, so a Challenge starter or a lazy answer can't pass. Test: content test "assert True alone fails" for every `python-tests` mission (Task 2).
4. **Redefining the subject** (the player writes their own `def can_open`) must not count as testing it. Test: "defining the function yourself doesn't count as calling it" (Task 1).
5. **Old saves after missions are inserted:** a save that restored Act I and early Act II missions before the new files existed keeps every restored mission unlocked. Test: `tests/regions.test.ts` "inserted test missions never lock a restored mission" (Task 4).

---

### Task 1: `python-tests` mode in the Python harness

**Files:**
- Modify: `src/python/harness.ts` (`run_mission` at :655, `_run_checks` at :320, header comment at :1-10)
- Test: `tests/harness.test.ts`

**Interfaces:**
- Produces (Python, inside `HARNESS_PY`):
  - `run_mission(user_code, check_code, hidden_code="", setup="", subject="") -> str`. The new trailing `subject` parameter defaults to `""`, so every existing caller is unchanged.
  - `TEST_STEP_LIMIT = 100_000`: the most line events one run of the player's tests may use, per version.
  - `class _TooLong(BaseException)`. It derives from `BaseException` so `except Exception:` in player code can't swallow it.
  - `_run_tests(subject_code: str, compiled_tests, out) -> dict` returns `{"error": None | {"type", "message", "line"}, "too_long": bool, "calls": int}`. It execs the subject as `subject.py` in a fresh namespace and wraps the **last top-level function the subject defines** (its *target*) in a call counter. It then execs the player's code as `main.py` under `sys.settrace` with the step limit, and always clears the trace.
  - Check-scope helper `caught(n: int, old: str, new: str, hint: str = "") -> bool`. It's added via `extra_scope` only in `python-tests` mode and records the label `f"Catch broken version {n}"`.
- Produces (TS): `harness.test.ts`'s local `run(code, checks, hidden, setup, subject = "")` gains `subject`.

- [ ] **Step 1: Write the failing tests** in `tests/harness.test.ts`, under a `describe("test-writing missions")`:

```ts
const SUBJECT = "def is_cold(t):\n    return t <= 0\n";
const tests = (body: string) => run(body, CHECKS, HIDDEN, "python-tests", SUBJECT);
const CHECKS = 'caught(1, "t <= 0", "t < 0", "Version 1 is wrong at exactly 0.")';
const HIDDEN = 'caught(2, "t <= 0", "t <= -5")';

test("good tests pass on the working code and catch every broken version", () => {
  const r = tests("assert is_cold(0) == True\nassert is_cold(-3) == True\nassert is_cold(4) == False\n");
  expect(r.error).toBeNull();
  expect(r.checks.map((c) => [c.label, c.passed])).toEqual([
    ["Your tests use assert", true],
    ["Your tests call is_cold", true],
    ["Catch broken version 1", true],
    ["Catch broken version 2", true],
  ]);
});

test("a broken version that slips through names it and gives the hint, not the code", () => {
  const r = tests("assert is_cold(-10) == True\nassert is_cold(4) == False\n");
  const v1 = r.checks.find((c) => c.label === "Catch broken version 1")!;
  expect(v1.passed).toBe(false);
  expect(v1.detail).toBe("Your tests passed on broken version 1. What input would show it's wrong? Version 1 is wrong at exactly 0.");
  expect(v1.detail).not.toContain("t < 0");
});

test("a failing assert on the working code is the player's error", () => {
  const r = tests("assert is_cold(0) == True\nassert is_cold(5) == True\n");
  expect(r.error).toMatchObject({ phase: "runtime", type: "AssertionError", line: 2 });
  expect(r.error!.message).toBe("this test failed on the working code. A test should pass when the code is right, so check what you expected.");
  expect(r.checks).toEqual([]);
});

test("a test file that never finishes is stopped by the step limit", () => {
  const r = tests("while True:\n    pass\n");
  expect(r.error).toMatchObject({ type: "TimeoutError" });
  expect(r.error!.message).toContain("100,000 steps");
});

test("assert True alone fails the built-in checks", () => {
  const r = tests("assert True\n");
  expect(r.checks.find((c) => c.label === "Your tests call is_cold")!.passed).toBe(false);
});

test("defining the function yourself doesn't count as calling it", () => {
  const r = tests("def is_cold(t):\n    return True\nassert is_cold(0)\n");
  const call = r.checks.find((c) => c.label === "Your tests call is_cold")!;
  expect(call.passed).toBe(false);
  expect(call.detail).toBe("Don't define is_cold yourself: the working code is already loaded. Call it and check what it returns.");
});

test("a broken version that loops forever on the player's input counts as caught", () => {
  const r = run("assert is_cold(1) == False\n",
    'caught(1, "return t <= 0", "while t > 0:\\n        pass\\n    return True")', "", "python-tests", SUBJECT);
  expect(r.checks.find((c) => c.label === "Catch broken version 1")!.passed).toBe(true);
});

test("a broken version whose text isn't in the subject fails loudly for authors", () => {
  const bad = run("assert is_cold(0)\n", 'caught(1, "nope", "x")', "", "python-tests", SUBJECT);
  expect(bad.checks.at(-1)).toMatchObject({ passed: false, detail: 'Broken version 1 doesn\'t apply: "nope" must appear exactly once in the subject.' });
});
```

- [ ] **Step 2: Run them and confirm they fail.** `npx vitest run tests/harness.test.ts -t "test-writing"`. Expected: FAIL (`run_mission` takes no `subject`; `caught` isn't defined).

- [ ] **Step 3: Implement it in `HARNESS_PY`.** In `run_mission`, when `setup.strip() == "python-tests"`:
  - Compile the player's code as usual, keeping syntax errors unchanged.
  - Call `_run_tests(subject, compiled, program_out)` and put its stdout in `result["stdout"]`.
  - If it returns an error, set `result["error"]` and run **no** checks. On the working version:
    - `AssertionError` gets the fixed message above, with the line from `_user_line`.
    - `_TooLong` becomes type `"TimeoutError"` with the message `"your tests took more than 100,000 steps on the working code. Look for a loop that never ends."`
    - Other exceptions use the existing `_explain`/type mapping.
  - Otherwise, before the authored checks, record two visible built-in checks. Give `_run_checks` a new optional parameter `before=None`, a list of `(label, passed, detail)` tuples it records first:
    - `"Your tests use assert"`: at least one `ast.Assert` node in the player's code. Hint: `"Write at least one line that starts with assert."`
    - `f"Your tests call {target}"`: `calls > 0` and no top-level `def` in the player's code shares a name with a subject function. Use the redefinition detail above, or else `"Your tests never call {target}. A test has to run the code to check it."`
  - `caught(n, old, new, hint)`:
    - If `old` isn't found exactly once in the subject, record a failure with the author detail above.
    - Otherwise run `_run_tests(subject.replace(old, new, 1), compiled, discard)`. Pass when it ends in any exception or `too_long`; this is the same rule the relay's `tests_in` uses.
    - On a miss, the detail is `f"Your tests passed on broken version {n}. What input would show it's wrong?"`, plus `" " + hint` when a hint is given.
  - Pass the two built-ins and `caught` through `extra_scope` so the existing hidden/visible bookkeeping applies unchanged. Update the header comment to list `caught`.

- [ ] **Step 4: Run them and confirm they pass.** `npx vitest run tests/harness.test.ts`. Expected: all PASS, including the pre-existing harness tests.

- [ ] **Step 5: Commit.** `git add src/python/harness.ts tests/harness.test.ts && git commit -m "feat(harness): python-tests mode with broken versions and a step limit"`

---

### Task 2: Carry the subject from Markdown to the player and the runner

**Files:**
- Modify: `src/content/parse.ts` (`Mission` interface :22-60; code-mission return :219-237; predict/terminal returns set `subject: ""`)
- Modify: `src/python/worker.ts` (`WorkerRequest`, the `run_mission` call)
- Modify: `src/python/runner.ts` (`run` options)
- Modify: `src/components/Game.tsx:396-401` (pass `subject: target.subject` for Python)
- Modify: `src/components/Brief.tsx` (after the objective at :254-257 and :400): render the subject
- Modify: `src/game/errors.ts` (Python explanations)
- Modify: `tests/content.test.ts` (`run()` gains `subject`; new describe)
- Modify: `docs/AUTHORING.md` (new `### Test-writing missions` under "Code mission format", after `### Python command-line projects`)

**Interfaces:**
- Consumes: `run_mission(..., setup, subject)` from Task 1.
- Produces:
  - `Mission.subject: string`, empty unless the mission has `## Subject`.
  - `PythonRunner.run(code, checks, hidden, options?: { mode?: "python" | "sql"; setup?: string; subject?: string })`
  - `WorkerRequest.subject?: string`

- [ ] **Step 1: Write the failing content tests.** Thread `subject` through `run()` in `tests/content.test.ts`. Every existing call site passes `mission.subject`, and the Python branch calls `runMission(code, checks, hidden, setup ?? "", subject ?? "")`. Then add:

```ts
const testMissions = codeMissions.filter((m) => m.setup.trim() === "python-tests");

test("test-writing missions exist", () => expect(testMissions.length).toBeGreaterThan(0));

test("a subject appears exactly when the setup is python-tests", () => {
  for (const m of codeMissions) expect(m.subject.trim() !== "").toBe(m.setup.trim() === "python-tests");
});

describe.each(testMissions)("$id (test-writing)", (mission) => {
  test("assert True alone fails", async () => {
    const r = await run("python", "assert True\n", mission.checks, mission.hiddenChecks, mission.setup, mission.subject);
    expect(passedAll(r)).toBe(false);
  });
  test("the subject is valid Python", () => {
    expect(() => pyodide.runPython(`compile(${JSON.stringify(mission.subject)}, "subject", "exec")`)).not.toThrow();
  });
});
```

`"test-writing missions exist"` fails until Task 3 lands. Mark it `test.todo` in this task and switch it to `test` in Task 3.

- [ ] **Step 2: Run and confirm failure.** `npx vitest run tests/content.test.ts -t "subject"`. Expected: FAIL, with a type error that `subject` doesn't exist on `Mission`.

- [ ] **Step 3: Implement.**
  - **Parser.** Parse `optionalCode("subject") ?? ""` for code missions, and set `""` elsewhere.
  - **Runner.** Pass `subject` through runner → worker → `run_mission`. The worker's non-SQL call becomes `runMission(code, checks, hidden, setup ?? "", subject ?? "")`. `Game.tsx` passes `{ setup: target.setup, subject: target.subject }` for non-SQL missions.
  - **Brief.** In `Brief.tsx`, when `mission.subject` is non-empty, render this under the objective in both places: a heading "The code you're testing" and `<Markdown source={"```python\n" + mission.subject + "```"} />`.
  - **Error explanations.** In `src/game/errors.ts`, add Python explanations:
    - `AssertionError`: "An assert line was false. In a test, that means the code didn't do what the test expects."
    - `TimeoutError`: "The code ran far longer than it should. Look for a loop whose condition never becomes false."
  - **Docs.** Document the format in `docs/AUTHORING.md`:
    - `## Setup` is `python-tests` and `## Subject` holds the working code. Its last top-level function is the one the tests must call.
    - `caught(n, old, new, hint)`. Each `old` appears once in the subject.
    - Visible versions go in `## Checks`; the rest go in `## Hidden checks`.
    - Hints describe the wrong *behaviour*, never the changed code.
    - The player's file is checked with `assert` only. pytest stays in the relay (Act V).

- [ ] **Step 4: Run and confirm passing.** `npm run check`. Expected: typecheck clean, all tests PASS (the todo is reported as todo).

- [ ] **Step 5: Commit.** `git add -A src tests docs/AUTHORING.md && git commit -m "feat: test-writing mission format with a visible subject"`

---

### Task 3: Act I mission, "Prove the interlock" (first appearance)

**Files:**
- Create: `src/content/act1/05e-prove-the-interlock.md`. It joins **Power router** (`symbol: controller`, `scene: tests`), right after `05c-safety-interlocks.md`.

**Interfaces:** Consumes the format from Task 2.

- [ ] **Step 1: Write the mission. Content:**
  - Frontmatter: `id: prove-the-interlock`, `title: Prove the interlock`, `skills: testing, conditionals`.
  - **Briefing:** the crew won't trust the airlock rule until it's proven.
  - **Objective:** write `assert` lines that check `can_open`. Your tests must pass on the working code below, and fail on a broken version that forgets to check for crew. Require at least the crew-inside case.
  - **Concept:** `assert <expression>` does nothing when the expression is true, and stops with an `AssertionError` when it's false. Show `assert can_open(True, False, False) == True`. Explain the idea in one sentence: a test is worth having only if it fails when the code is wrong. That's why the game hides broken versions and checks that your tests notice.
  - **Subject:**

```python
def can_open(pressure_ok, crew_inside, override):
    return (pressure_ok and not crew_inside) or override
```

  - **Checks** (version 1 is visible, so Run gives full feedback on this first one): `caught(1, "pressure_ok and not crew_inside", "pressure_ok", "Version 1 forgets someone. What should happen when crew are inside and there's no override?")`
  - **Hidden checks:** none.
  - **Starter: guided:** `assert can_open(True, False, False) == True`, then `# Check: with crew inside and no override, the door stays shut.` This starter doesn't catch version 1, which keeps the content test honest.
  - **Starter: standard:** the comment alone.
  - **Starter: challenge:** empty.
  - **Hints:**
    1. Copy the first assert and change one argument.
    2. With crew inside, `crew_inside` is `True`.
    3. `assert can_open(True, True, False) == False`.
  - **Solution:** the guided assert, plus `assert can_open(True, True, False) == False` and `assert can_open(False, True, True) == True`.
  - **Restored:** the airlock rule is proven, and the crew trusts the door.

- [ ] **Step 2: Switch `"test-writing missions exist"` from `test.todo` to `test`, then run the content tests.** `npx vitest run tests/content.test.ts -t "prove-the-interlock|test-writing missions exist"`. Expected: PASS. The solution passes, every starter fails, and `assert True` fails.

- [ ] **Step 3: Commit.** `git add src/content/act1/05e-prove-the-interlock.md tests/content.test.ts && git commit -m "content(act1): first test-writing mission, Prove the interlock"`

---

### Task 4: Act I mission, "Prove the panel count", plus old-save safety

**Files:**
- Create: `src/content/act1/10e-prove-the-panel-count.md`. It joins **Solar array** (`symbol: equipment`, `scene: tests`), after `10d-balance-the-lift.md`.
- Test: `tests/regions.test.ts`

- [ ] **Step 1: Write the failing unlock test** in `tests/regions.test.ts` using the file's `player()` helper:

```ts
test("inserted test missions never lock a restored mission", () => {
  const inserted = new Set(["prove-the-interlock", "prove-the-panel-count", "prove-the-snow-line", "prove-the-loading-order", "prove-the-duplicate-check"]);
  const oldSave = player("new", missions.filter((m) => (m.region === ridge || m.region === survey) && !inserted.has(m.id)).map((m) => m.id));
  missions.forEach((m, i) => {
    if (oldSave.completions[m.id]) expect(isUnlocked(missions, oldSave, i)).toBe(true);
    if (inserted.has(m.id)) expect(isUnlocked(missions, oldSave, i)).toBe(true);
  });
});
```

- [ ] **Step 2: Write the mission. Content:**
  - Frontmatter: `id: prove-the-panel-count`, `skills: testing, lists, loops`.
  - **Objective:** test `count_dead`. One broken version is **hidden** this time; Submit tells you whether you caught it. This is the first step up from Task 3.
  - **Subject:** the `count_dead` solution from `act1/10b-count-dead-panels.md`.
  - **Checks:** none beyond the built-ins. Leave the section with one comment line, `# The built-in checks run first; broken versions are hidden.`, because `## Checks` is required.
  - **Hidden checks:** `caught(1, "                dead += 1\n    return dead", "                dead += 1\n        return dead", "Version 1 stops early. Does any of your tests have a dead panel after the first row?")`
  - **Starters:**
    - Guided: `assert count_dead([[40, 0, 38]]) == 1`, plus a comment suggesting a second row.
    - Standard: the comment alone.
    - Challenge: empty.
  - **Hints:** a grid with two rows; put a `0` in the second row; `assert count_dead([[40, 0], [0, 0]]) == 3`.
  - **Solution:** three asserts, including a two-row grid and an all-alive grid that returns `0`.

- [ ] **Step 3: Run.** `npx vitest run tests/content.test.ts tests/regions.test.ts`. Expected: PASS. The regions test only loops over missions that are loaded, so ids from Tasks 5–7 that don't exist yet are simply skipped.

- [ ] **Step 4: Commit.** `git add src/content/act1/10e-prove-the-panel-count.md tests/regions.test.ts && git commit -m "content(act1): Prove the panel count; old saves keep their unlocks"`

---

### Task 5: Act II mission, "Prove the snow line" (edge cases begin)

**Files:**
- Create: `src/content/act2/02e-prove-the-snow-line.md`. It joins **Map archive** (`symbol: equipment`, `scene: tests`), after `02c-find-the-snow-line.md`.

- [ ] **Step 1: Write the mission.**
  - Frontmatter: `skills: testing, searching`.
  - **Concept** (new idea, kept short): bugs hide at the edges. Test the first position, past the end, and repeated values.
  - **Subject:** the `first_at_least` solution from `02c`, verbatim.
  - **Checks:** version 1 is visible:
    - `caught(1, "high = len(heights)", "high = len(heights) - 1", "Version 1 is wrong when every height is below the limit.")`
  - **Hidden checks:**
    - `caught(2, "if heights[mid] < limit:", "if heights[mid] <= limit:", "Version 2 is wrong when the limit appears more than once.")`
    - `caught(3, "low = 0", "low = 1", "Version 3 never answers 0. What if the first height already meets the limit?")`
  - **Starters:**
    - Guided: one middle-of-the-list assert, plus three comments, one per edge.
    - Standard: the comments alone.
    - Challenge: empty.
  - **Solution:** asserts for `([200, 900], 1500) -> 2`, `([200, 900, 1500, 1500, 2100], 1500) -> 2` and `([1500, 2100], 100) -> 0`.

- [ ] **Step 2: Run.** `npx vitest run tests/content.test.ts -t "prove-the-snow-line"`. Expected: PASS.

- [ ] **Step 3: Commit.** `git add src/content/act2/02e-prove-the-snow-line.md && git commit -m "content(act2): Prove the snow line"`

---

### Task 6: Act II mission, "Prove the loading order"

**Files:**
- Create: `src/content/act2/03e-prove-the-loading-order.md`. It joins **Sample sorter** (`symbol: instrument`, `scene: tests`), after `03d-loading-order.md`.

- [ ] **Step 1: Write the mission.**
  - Frontmatter: `skills: testing, sorting`.
  - **Subject:** `loading_key` and `loading_order` from `03d`. `loading_order` is last, so it's the target.
  - **Checks:** version 1 is visible:
    - `caught(1, "return (-weight, label)", "return (weight, label)", "Version 1 puts the wrong crates first.")`
  - **Hidden checks:**
    - `caught(2, "return (-weight, label)", "return -weight", "Version 2 gets crates of equal weight in the wrong order. Try two of them, listed out of alphabetical order.")`
    - `caught(3, "return sorted(crates, key=loading_key)", "crates.sort(key=loading_key)\n    return crates", "Version 3 changes the list you hand it. Keep a copy and check it afterwards.")`
  - **Concept:** two short new points:
    1. Comparing lists of tuples with `==`.
    2. Checking that the input wasn't changed: `before = list(crates)`, call the function, then `assert crates == before`.
  - **Solution:** asserts for heaviest-first, a tie listed as `[("tools", 20), ("seed", 20)]`, and the original list left unchanged.

- [ ] **Step 2: Run.** `npx vitest run tests/content.test.ts -t "prove-the-loading-order"`. Expected: PASS.

- [ ] **Step 3: Commit.** `git add src/content/act2/03e-prove-the-loading-order.md && git commit -m "content(act2): Prove the loading order"`

---

### Task 7: Act II mission, "Prove the duplicate check" (Act II assessment-style finish)

**Files:**
- Create: `src/content/act2/06e-prove-the-duplicate-check.md`. It joins **Index vault** (`symbol: instrument`, `scene: tests`), after `06d-scrambled-labels.md`.

- [ ] **Step 1: Write the mission.**
  - Frontmatter: `skills: testing, hashing`.
  - **Visibility:** all three versions are **hidden**. There's no Guided starter beyond a single comment, because by now the player has seen the format four times.
  - **Subject:** `has_duplicate` from `06b`.
  - **Hidden checks:**
    - `caught(1, "    seen = set()\n    for code in codes:\n        if code in seen:\n            return True\n        seen.add(code)\n    return False", "    for i in range(1, len(codes)):\n        if codes[i] == codes[i - 1]:\n            return True\n    return False", "Version 1 only notices a repeat when the two codes sit side by side.")`
    - `caught(2, "for code in codes:", "for code in codes[:-1]:", "Version 2 misses a repeat at the very end of the list.")`
    - `caught(3, "    return False", "    return len(codes) == 0", "Version 3 is wrong about an empty list.")`
  - **Starters:** standard and guided are both `# Test has_duplicate here.` Challenge is empty.
  - **Solution:** asserts for a non-adjacent repeat, a repeat in the last position, `[]` returning `False`, and a list with no repeats.

- [ ] **Step 2: Run the full check.** `npm run check`. Expected: PASS, including "test-writing missions exist" and the regions test with all five ids present.

- [ ] **Step 3: Commit.** `git add src/content/act2/06e-prove-the-duplicate-check.md && git commit -m "content(act2): Prove the duplicate check"`

---

### Task 8: Hand off to Act V's pytest missions

**Files:**
- Modify: `src/content/act5/11a-run-the-tests.md` and `11b-write-a-test.md` (Concept prose only)
- Modify: `docs/CURRICULUM.md` (mark "test design" as started, pointing to these missions), and `docs/ROADMAP.md`'s mission count line only if it's already being touched (see the spec's stale-docs note)

- [ ] **Step 1: Edit the prose.**
  - **`11a`'s Concept:** open with one sentence linking back. "You've written `assert` lines at the power router and the survey office. pytest runs files full of them, one test function at a time."
  - **`11b`'s "break the code on purpose" paragraph:** add "This is what the broken versions in earlier missions did for you. From here on, you'll do it yourself." Don't change checks, setup or solutions.

- [ ] **Step 2: Run.** `npm run check`, plus `npx vitest run tests/relay-content.test.ts -t "run-the-tests|write-a-test"` where the VM is built. Expected: PASS. Only prose changed, so the relay tests behave as before.

- [ ] **Step 3: Commit.** `git commit -am "content(act5): connect pytest missions to the earlier test-writing missions"`

---

## Self-review notes

- **Spec coverage:**
  - Row 3 (browser kind, Act I start, Act II edge cases, handoff to `mutant`): Tasks 1–8.
  - Gentle first appearance: Task 3 has a visible version and a Guided starter.
  - No backend: everything runs in the Pyodide worker.
  - Old saves: Task 4's regions test.
- **Lamps:** missions join existing systems, so a returning player sees those systems' lamps go back to "underway" until they play the new mission. This is accepted, because the spec forbids re-locking, not re-dimming. Adding one-mission systems instead would need five new globally unique names.
- **Coordination:** plan 02 (find-the-bug) also inserts Act I/II files. These filenames (`05e`, `10e`, `02e`, `03e`, `06e`; plan 02 uses `04d`, `05d`, `07d`, `08c`, `12d` and Act II `02d`) are reserved in README.md. Systems are normally two to four missions (`docs/AUTHORING.md`). Task 8 also updates AUTHORING.md: "a system may hold one extra practice mission (find-the-bug or test-writing), up to five". `10e`, `03e` and `06e` rely on that, and so does Map archive (`02d` from plan 02 plus `02e`).
