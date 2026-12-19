# Learning features: overview and flow

This is the shared spec for seven plans. Each plan in this folder implements one feature and argues from this file. Decisions were settled with Dylan on 2026-12-18.

## Who this is for

- **Now:** Dylan, as learner #1 replaying from Act I, and two friends who are learning to code.
- **Later:** a free public release on self-hosted directories (selfh.st). Don't build for it yet, but don't block it either: no backend, no accounts, no tracking. Keep GPL packaging possible.

## What "done" means for a learner

The learner can pass a junior technical screen **and** can build and ship their own small project. The job-ready route ends with that project, reviewed with the find-the-bug and test-writing skills.

## Global rules (every plan)

1. **Never re-lock progress.** New missions are added so that no mission a player has restored becomes locked (`isUnlocked`, `src/game/rules.ts`). Existing saves load unchanged. New save fields are optional and default safely.
2. **30-minute sessions.** A typical mission takes 5–15 minutes. Nothing new needs more than 30 minutes in one sitting; longer work is split into checkpointed missions.
3. **Gentle first appearance.** Every new mission type first appears in a guided, small form with the format explained, before any harder version.
4. **Challenge without getting lost.** Each step is a little harder than the last, and help is always reachable: hints, easier starters and the existing stuck rules. No-help mode is opt-in.
5. **No backend, no AI calls, no analytics.** Everything runs and is checked in the browser (Pyodide worker or the v86 relay VM). Progress stays in `localStorage` / IndexedDB.
6. **Content is tested.** Every new mission passes the content tests: the solution passes, starters fail, and new kinds get equivalent checks in `tests/content.test.ts` or a sibling test.
7. **Follow `docs/AUTHORING.md`** for mission format and voice. Use plain language with no jargon the learner hasn't been taught yet.
8. **Build workflow:** Astra (Codex) implements each task, and an Opus review of the actual diff is required before acceptance. Nothing is pushed or merged without Dylan's OK.

## Where each feature sits in the game

| # | Feature | Where | First appearance | Plan |
|---|---|---|---|---|
| 1 | Job-ready route | Layered over all tracks. It marks a recommended main road and labels other regions as optional side trips. It ends in a final project. | Visible from the first screen | [01-job-ready-route.md](01-job-ready-route.md) |
| 2 | Find-the-bug missions | A `code` mission with `inspect: stated|unstated` and a `## Faults` section (no new kind), woven every ~5–8 missions from Act I onward | Act I, after functions: one bug in about 5 lines, and the briefing says there is exactly one | [02-find-the-bug.md](02-find-the-bug.md) |
| 3 | Test-writing missions | A `code` mission with Setup `python-tests` and a `## Subject` section (no new kind). The player writes `assert` checks that must catch hidden broken versions. It grows into the existing pytest/`mutant` missions in Act V | Act I, after `if`/functions: catch one broken version with one `assert` | [03-test-writing.md](03-test-writing.md) |
| 4 | No-help mode | A player setting (Challenge starters, hints locked until 2 submissions, optional timer), plus a "blind replay" of each finished region | The setting from day one; the blind replay once a region is finished | [04-no-help-mode.md](04-no-help-mode.md) |
| 5 | Explain it | An optional prompt after region finales and independent missions. Pick the best of 3–4 explanations, where the wrong ones are common misconceptions and each says why it's wrong. There's an optional free-text box first, compared against the model answer with self-marking. Checked locally. | End of Act I's first independent mission | [05-explain-it.md](05-explain-it.md) |
| 6 | Unfamiliar-codebase field jobs | Terminal (v86) missions between acts from Act V onward. Read a project you didn't write, trace a feature, find and fix a bug, add a small feature. Split into 2–4 checkpointed missions per job. | After Act V (modules + pytest) | [06-codebase-field-jobs.md](06-codebase-field-jobs.md) |
| 7 | Friend playtests | No code. A check-in guide covering what to ask, when, and what each answer changes. Dylan asks friends directly. | Now | [07-friend-playtests.md](07-friend-playtests.md) |

### Difficulty ramps

- **Find-the-bug.** Acts I–II: exactly one bug, and the count is stated. Acts III–V: 1–3 bugs, count stated. Act VI onward: count not stated. Late review missions (Act IX capstone onward) include zero-bug changes about 1 in 5 times, so learners also practise not "fixing" correct code. Act IX's `review-the-pr` gets a blind sibling. The existing mission stays.
- **Test-writing.** Act I: one `assert` catches one broken version. Act II: several broken versions, including edge cases (empty list, off-by-one). Act V: hands off to the existing pytest/`mutant` terminal missions, with the browser format as the warm-up.
- **Explain it.** Early prompts ask *what* the code does. Later ones ask *why* it's correct or *why* it's fast enough.
- **Field jobs.** The first job is about 150–300 lines in 3–5 files with a clear README. Later jobs are larger with weaker docs.

### Build order

Easy end first, because Dylan is replaying from Act I:

1. Job-ready route skeleton (01)
2. Find-the-bug and test-writing, Act I–II content (02, 03)
3. No-help mode (04)
4. Explain it (05)
5. Codebase field jobs (06)

The friend check-in guide (07) is in use from now on.

## Reserved ids (agreed across plans)

- **Regions.** `act49` "The open field" is the final project (plan 01), a side project after Act IX. `act50` "Job I: The weather post" is the first field job (plan 06), a side project after Act V, and it's on the route.
- **Act I/II filenames.**
  - Plan 02 (find-the-bug) uses `act1/04d`, `07d`, `08c`, `12d` and `act2/02d`.
  - Plan 03 (test-writing) uses `act1/05e`, `10e` and `act2/02e`, `03e`, `06e`.
- **System size.** A system normally has two to four missions. It may take one extra practice mission (find-the-bug or test-writing), up to five. Plan 03 updates `docs/AUTHORING.md` to say so.
- **Merge order.** Branch `feat/local-save-protection` isn't merged yet and changes save handling. Merge it before building plans 01, 04 or 05, which add save fields.
- **Skill ids.** Plan 03 adds `testing`. Plan 02 adds `reading-code`.
- **Unlocking.** An unplayed inspection mission never blocks the one after it (plan 02 changes `isUnlocked`). Test missions are normal missions. Both plans include tests showing old saves lose no unlocks.

## Known facts from the codebase (2026-12-18)

- **Mission parser:** `src/content/parse.ts`. Kinds are `code`, `predict` and `terminal`. Starters are guided, standard and challenge, picked by `supportChoice` in `src/game/rules.ts`.
- **Assessments:**
  - `assessment: true` forces the Challenge starter and locks hints until 2 submissions (`ASSESSMENT_HINT_THRESHOLD`).
  - The Support menu offers Adaptive or a fixed level (`profile.fixedSupport`).
- **Browser checks:** `run_mission(user_code, check_code, hidden_code, setup)` in `src/python/harness.ts`. Checks get `source`, `namespace`, `expect` and `check`. No browser-side mutant helper exists yet.
- **Terminal checks:** `src/relay/checks.ts` has `tests_in`, `copy_of` and `mutant`, used in Act V (`act5/11c`, `11d`, `12a`).
- **Multi-file work:** browser missions have one editor buffer. Terminal missions seed files from a bash `## Setup`; the largest is `act5/12a-extend-the-fleet.md`, at about 190 lines.
- **Free text:** the only free text is the field-note notebook (`save.notebook`). There are no LLM calls.
- **Progress:** stored in `localStorage` under `outpost.save`, with backup/restore JSON.
- **Routes:** no curated cross-act route exists. Tracks and regions are in `src/content/regions.ts`. Python has 632 missions, plus Go 77, C 53, SQL 46, JS 44 and TS 36.
- **Tests:** `npm run check` runs typecheck plus vitest. `tests/content.test.ts` validates every mission.
- **Stale docs:** `docs/LEARNING.md` and `docs/ROADMAP.md` still say 637 missions in 35 acts, which is out of date. Fix them in passing when a plan touches them.
