# Outpost RPG Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete Boot.dev-style RPG progression, loot, economy, dossier, visual frontier map, and solo crisis boss layer native to Outpost's Kestrel Ridge world while keeping coding fast, unlimited, and pedagogically honest.

**Architecture:** Pure deterministic RPG engine (`src/game/rpg.ts`) hooked into `SaveData` v1 (`src/game/save.ts`) via optional `rpg` state and explicit mission/region submit context from `Game.tsx`. Three new content catalogs (`avatars`, `commendations`, `bosses`), local painted-enamel artwork under `public/art/`, device-local `Quiet HUD` and synthesized Web Audio modules, two native `<dialog>` panels (`DossierDialog`, `DepotDialog`), an interactive SVG `FrontierMap` inside `AtlasDialog`, and non-blocking inline reward/boss UI inside `Brief`, `Results`, and corner toasts.

**Tech Stack:** React 19, TypeScript, Vite 8, Vitest (`environment: "node"`, `renderToStaticMarkup`), Web Audio API, `image-generator` + `sips`/`cwebp` for `public/art/`.

**Spec:** [2026-11-25-outpost-rpg-design.md](file:///Users/yirpz/Documents/outpost-rpg/docs/superpowers/specs/2026-11-25-outpost-rpg-design.md)

## Global Constraints

- Offline/self-hosted static site: zero CDN image/font/audio requests; all raster assets live under `public/art/`.
- Vitest runs in `environment: "node"` (`vite.config.ts`): every new game module and React component must render cleanly via `renderToStaticMarkup` with guarded `window`, `document`, `localStorage`, `AudioContext`, and `matchMedia`.
- Preserve existing compatibility hooks: `AtlasDialog` heading `"Station atlas"`, track tabs, search bar, `track-switcher`, `region-switcher`, `"Display shift"`, `data-tour` attributes (`brief`, `bench-controls`, `mimic-board`, `region-switcher`, `topbar-tools`), and `TOUR_STEPS.length === 5`.
- Keep `SaveData.version === 1` with optional validated `rpg?: RpgState`; `src/game/save.ts` must never import `src/content/index.ts` (avoid `import.meta.glob` circular deps). Device preferences (`quietHud`, `soundEnabled`) live in `localStorage` under `outpost.rpgPrefs.v1`.
- Zero play restrictions: no energy/hearts/cooldowns, no mission or help gates, no blocking post-mission reward modals, and zero corruption of `SkillsDialog` verdicts (`Practiced` / `Demonstrated` / `Retained`) or adaptive support.
- Painted-enamel industrial frontier visual identity (`#1d2623`, `#2b6a5b`, `#eba640`, `#6dbfa5`): no fantasy robes/potions or purple cyberpunk neon.

## Review Focus

1. **Legacy v1 vs. malformed `rpg` saves:** `parseSave` must accept legacy v1 JSON lacking `rpg` (while `Game` hydrates it once via `hydrateRpg`) and reject tampered/malformed `rpg` payloads (negative `xp`/`salvage`, invalid `avatarId`, unknown crate tier, invalid ISO dates, non-array `scannedClears`) — pinned in Task 3 & Task 7.
2. **Local calendar date / DST transitions:** `calendarDaysBetween` across `23:59` → `00:01` or 23h/25h DST boundary days must compute exact integer calendar days via `Date.UTC(y, m - 1, d)` rather than raw millisecond division — pinned in Task 2.
3. **`Diagnostic Scan` isolation & anti-double-dip:** Arming `Diagnostic Scan` on Mission A must protect only `missionId === rpg.scanActiveFor`, never leak to Mission B, clear on pass or `replay`, record `scannedClears` to block duplicate Mastery Upgrade payouts on later un-scanned replays, and keep `SkillsDialog` honest (`Practiced` via `hintsRevealed`/`solutionsViewed`) — pinned in Task 2 & Task 3.
4. **Crisis Boss (`alsoRestores`) skip-ahead & remainder replay:** Passing an Act Finale replaces the base `60/20` payout (`+1` Spree max, never skipping `spree % 5` crate drops), increments `DailyOrderProgress.missionsCompleted` and `activityDays` by `1` (not `1 + N`), suppresses System/Act bonus windfalls for skipped systems, and pays exact remainder (`+45/+15` clean or `+25/+9` assisted) when genuinely solving a `viaAssessment`-only mission later — pinned in Task 2.
5. **Node SSR rendering & missing image fallback:** `DossierDialog`, `DepotDialog`, `FrontierMap`, `CrisisBossCard`, `RpgToasts`, and `Game` with/without `Quiet HUD` must render under `renderToStaticMarkup` in Node without browser globals and provide explicit dimensions plus CSS/SVG container fallbacks for art assets — pinned in Task 5, Task 6 & Task 7.

---

## File Structure

- **Create `src/content/avatars.ts`**: Static catalog of 6 engineer avatars (`AvatarId`, `AVATARS`, `isAvatarId`).
- **Create `src/content/commendations.ts`**: Static catalog of 12 achievement badges and unlockable titles (`CommendationId`, `COMMENDATIONS`, `isCommendationId`, `titleForCommendation`).
- **Create `src/content/bosses.ts`**: Static Crisis Boss encounter metadata for all 31 regions (`BossDef`, `BOSSES`, `bossForRegion`).
- **Create `src/game/rpg.ts`**: Pure RPG progression, payout/anti-farming, Surge Shield, Clean Spree, Supply Crate, Depot, Daily Orders, DST-safe Streaks, Commendation evaluation, `hydrateRpg`, `diffRpgReward`, `bossIntegrityPct`, and `validateRpgState`.
- **Create `src/game/rpgPrefs.ts`**: SSR-safe `localStorage` preferences (`outpost.rpgPrefs.v1`) for `{ quietHud: boolean; soundEnabled: boolean }`.
- **Create `src/game/rpgAudio.ts`**: SSR-safe synthesized Web Audio cues (`playRpgCue`) with lazy `AudioContext` init.
- **Create `public/art/**`**: 20 compressed painted-enamel `.webp` assets (`avatars/`, `crates/`, `items/`, `bosses/`, `map-terrain.webp`).
- **Create `src/components/DossierDialog.tsx`**: Engineer Dossier modal (callsign, avatar picker, title selector, XP bar, stats, 84-day activity heatmap, commendations shelf).
- **Create `src/components/DepotDialog.tsx`**: Crates, Supply Depot (4 buyables + Field Kit + dormant Phase-2 `UNIT-04 Neural Ration` seam), and Daily Orders modal.
- **Create `src/components/FrontierMap.tsx`**: Interactive SVG track node/conduit map layered over `/art/map-terrain.webp` with keyboard accessibility and Boss indicators.
- **Create `src/components/CrisisBossCard.tsx`**: Act Finale Crisis Boss card with live Integrity/Threat bar.
- **Create `src/components/RpgToasts.tsx`**: Non-blocking auto-dismissing corner event toasts (`max 2`).
- **Modify `src/game/save.ts`**: Optional `rpg?: RpgState` on `SaveData`, `parseSave` validation, 6 RPG reducer actions, `rpgContext` integration on `submitted`/`review-submitted`, and `replay` scan clearing.
- **Modify `src/components/AtlasDialog.tsx`**: Add `Map` / `List` view toggle defaulting to `Map` while keeping search, tabs, and detail pane intact.
- **Modify `src/components/Brief.tsx`**: Render `CrisisBossCard` on assessments and `Run Diagnostic Scan` trigger in Hints when un-restored.
- **Modify `src/components/Results.tsx`, `src/components/Bench.tsx`, `src/components/TerminalBench.tsx`**: Thread optional `rpgReward` into `RestoredBanner` for compact inline completion payouts.
- **Modify `src/components/Game.tsx`**: Hydrate `save.rpg` on mount/load, pass `rpgContext` on submit, render top-bar RPG cluster, dialogs, toasts, sound cues, and `ProgressMenu` `RPG HUD` + `Sound effects` toggles.
- **Modify `src/styles.css`**: Painted-enamel styling for RPG topbar, dialogs, heatmap, Frontier Map, Crisis Boss bar, toasts, Day/Night themes, and responsive layout.
- **Create `tests/rpg-content.test.ts`, `tests/rpg.test.ts`, `tests/rpg-save.test.ts` & modify `tests/navigation-ui.test.tsx`**: Full unit and SSR UI test coverage.

---

### Task 1: RPG Content Catalogs (`avatars`, `commendations`, `bosses`)

**Files:**
- Create: `src/content/avatars.ts`
- Create: `src/content/commendations.ts`
- Create: `src/content/bosses.ts`
- Test: `tests/rpg-content.test.ts`

**Interfaces:**
- Consumes: `REGIONS`, `type TrackId` from `src/content/regions.ts`.
- Produces:
  - `src/content/avatars.ts`: `AVATAR_IDS`, `type AvatarId`, `type AvatarDef`, `AVATARS`, `isAvatarId(v: unknown): v is AvatarId`, `avatarById(id: AvatarId): AvatarDef`
  - `src/content/commendations.ts`: `COMMENDATION_IDS`, `type CommendationId`, `type CommendationDef`, `COMMENDATIONS`, `isCommendationId(v: unknown): v is CommendationId`, `titleForCommendation(id: string | null | undefined): string | null`
  - `src/content/bosses.ts`: `type BossDef`, `BOSSES: Record<string, BossDef>`, `bossForRegion(regionId: string): BossDef`

- [ ] **Step 1: Write the failing catalog test in `tests/rpg-content.test.ts`**

```ts
import { expect, test } from "vitest";
import { AVATARS, isAvatarId } from "../src/content/avatars";
import { BOSSES, bossForRegion } from "../src/content/bosses";
import { COMMENDATIONS, isCommendationId, titleForCommendation } from "../src/content/commendations";
import { REGIONS } from "../src/content/regions";

test("avatar catalog defines 6 painted-enamel engineer portraits", () => {
  expect(AVATARS).toHaveLength(6);
  expect(new Set(AVATARS.map((a) => a.id)).size).toBe(6);
  for (const avatar of AVATARS) {
    expect(isAvatarId(avatar.id)).toBe(true);
    expect(avatar.src).toBe(`/art/avatars/${avatar.id}.webp`);
  }
  expect(isAvatarId("wizard")).toBe(false);
});

test("commendations catalog defines 12 unique badges and equippable titles", () => {
  expect(COMMENDATIONS).toHaveLength(12);
  expect(new Set(COMMENDATIONS.map((c) => c.id)).size).toBe(12);
  for (const badge of COMMENDATIONS) expect(isCommendationId(badge.id)).toBe(true);
  expect(titleForCommendation("retention-steward")).toBe("Retention Steward");
  expect(titleForCommendation("unknown")).toBeNull();
});

test("boss catalog covers all 31 regions with matching track emblems", () => {
  expect(Object.keys(BOSSES).length).toBe(REGIONS.length);
  for (const region of REGIONS) {
    const boss = bossForRegion(region.id);
    expect(boss.regionId).toBe(region.id);
    expect(boss.track).toBe(region.track);
    expect(boss.threatName.trim().length).toBeGreaterThan(3);
    expect(boss.emblemSrc).toBe(`/art/bosses/${region.track}-crisis.webp`);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/rpg-content.test.ts`
Expected: FAIL with missing module errors (`../src/content/avatars`, etc.).

- [ ] **Step 3: Implement `src/content/avatars.ts`, `src/content/commendations.ts`, and `src/content/bosses.ts`**

- `src/content/avatars.ts`: Export the 6 spec IDs (`"ridge-mechanic"`, `"signal-operator"`, `"cartographer"`, `"archive-keeper"`, `"drone-wrangler"`, `"cryo-tech"`), display names, role labels, and `/art/avatars/<id>.webp` paths. Keep pure static TS with zero `import.meta.glob` or browser APIs.
- `src/content/commendations.ts`: Export the exact 12 spec badge IDs (`first-light`, `system-online`, `act-restored`, `boss-slayer`, `multi-track`, `polyglot`, `sharpshooter-5`, `sharpshooter-15`, `streak-7`, `retention-steward`, `crate-cracker`, `level-10`), descriptions, and spec titles (`Spark Starter`, `Sector Responder`, `Crisis Specialist`, `Polyglot Tech`, `Precision Operator`, `Retention Steward`, `Ridge Veteran`, `null` for the other 5).
- `src/content/bosses.ts`: Import `REGIONS` and `type TrackId` from `./regions`. Define unique Kestrel Ridge frontier crisis entries (`title`, `threatName`, `subtitle`, `track`, `emblemSrc`) for every `act1`..`act31`, with `bossForRegion` falling back cleanly to `BOSSES.act1`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/rpg-content.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/content/avatars.ts src/content/commendations.ts src/content/bosses.ts tests/rpg-content.test.ts
git commit -m "feat(rpg): add avatar, commendation, and crisis boss catalogs"
```

---

### Task 2: Core RPG Progression, Economy & Streak Engine (`src/game/rpg.ts`)

**Files:**
- Create: `src/game/rpg.ts`
- Test: `tests/rpg.test.ts`

**Interfaces:**
- Consumes: `AvatarId`, `isAvatarId` from `../content/avatars`; `isCommendationId` from `../content/commendations`; `type Mission`, `type MissionKind`, `type SupportLevel` from `../content/parse`; `trackOfRegion` from `../content/regions`; `type SaveData`, `type Completion` from `./save` (type-only import so there is no runtime cycle).
- Produces:
  - Constants: `MAX_SHIELDS = 3`, `MAX_CRYO_CELLS = 5`, `MAX_DIAGNOSTIC_SCANS = 5`, `OVERCLOCK_CHARGES_PER_CELL = 5`, `SPREE_CRATE_INTERVAL = 5`, `DEPOT_COSTS = { shield: 40, overclock: 60, cryo: 45, scan: 35 }`, `FRONTIER_RANKS`
  - Types: `CrateTier`, `SupplyCrate`, `DepotItemId`, `OrderId`, `DailyOrderProgress`, `RpgState`, `RpgSubmitContext` (`{ missionKind: MissionKind; region: string; system: string; isAssessment: boolean; completesSystem: boolean; completesRegion: boolean; dueMaintenanceCount: number; completedTracksCount: number; hasRetainedSkill: boolean; allCampaignRestored: boolean }`), `RpgEvent`, `RpgRewardSummary`, `CrateOpenResult`
  - Functions:
    - `emptyRpgState(withWelcomeCrate?: boolean, nowIso?: string): RpgState`
    - `xpNeededForLevel(level: number): number`
    - `levelFromXp(xp: number): { level: number; xpIntoLevel: number; xpToNextLevel: number }`
    - `rankForLevel(level: number): string`
    - `activeTitleFor(rpg: RpgState): string`
    - `localDateKey(nowIso?: string): string`
    - `calendarDaysBetween(fromDateKey: string, toDateKey: string): number`
    - `crateTierForSpree(spree: number): CrateTier | null`
    - `applyCampaignSubmitRpg(prevSave: SaveData, payload: { missionId: string; passed: boolean; support: SupportLevel; alsoRestores: string[]; solutionViewed?: boolean; now: string; context?: RpgSubmitContext }): RpgState` (reads `prevSave.submits[missionId] ?? 0` and adds `1` for current attempt)
    - `applyReviewSubmitRpg(prevSave: SaveData, payload: { skill: string; missionId: string; round: number; passed: boolean; now: string; context?: RpgSubmitContext }): RpgState` (reads `(prevSave.submits[missionId] ?? 0) + 1` for the `<= 2` clean maintenance check)
    - `evaluateCommendations(rpg: RpgState, ctx: { completedMissions: number; completedTracksCount: number; hasRetainedSkill: boolean }, nowIso: string): Record<string, string>`
    - `openSupplyCrate(rpg: RpgState, crateId: string, rng?: () => number, fixedRolls?: [number, number]): { nextRpg: RpgState; loot: CrateOpenResult } | null`
    - `buyDepotItem(rpg: RpgState, item: DepotItemId): RpgState | null`
    - `activateDiagnosticScan(rpg: RpgState, missionId: string): RpgState | null`
    - `dailyOrderStatuses(rpg: RpgState, dueMaintenanceCount: number, nowIso?: string): Array<{ id: OrderId; label: string; progress: number; target: number; rewardText: string; complete: boolean; claimed: boolean }>`
    - `claimDailyOrder(rpg: RpgState, orderId: OrderId, nowIso: string, dueMaintenanceCount?: number): RpgState | null`
    - `hydrateRpg(save: SaveData, catalog: Mission[], reviews: Mission[], nowIso?: string): RpgState`
    - `diffRpgReward(prevSave: SaveData, nextSave: SaveData): RpgRewardSummary | null`
    - `bossIntegrityPct(totalChecks: number, passedChecks: number, hasError: boolean, restored: boolean): number`
    - `hasUnreadRpgRewards(rpg: RpgState | undefined, dueMaintenanceCount: number, nowIso?: string): boolean`
    - `validateRpgState(value: unknown): RpgState | null`

- [ ] **Step 1: Write failing unit tests in `tests/rpg.test.ts`**

Cover all core rules and Review Focus edge cases:
- `test("xp curve and rank derivation follow spec formula across levels 1 to 100")`: assert `xpNeededForLevel(1) === 100`, `levelFromXp(0)` is `{ level: 1, xpIntoLevel: 0, xpToNextLevel: 100 }`, `levelFromXp(100).level === 2`, `rankForLevel(1) === "Field Apprentice"`, `rankForLevel(85) === "Frontier Legend"`.
- `test("campaign payout awards anti-farming amounts, one-time mastery upgrade, and overclock 2x charges")`: clean Standard first pass (`+60 XP, +20 ◆, spree=1`), repeat clean pass (`0 XP, 0 ◆, spree=1`), Guided pass (`+40 XP, +14 ◆, spree` unchanged), later clean replay Mastery Upgrade (`+25 XP, +10 ◆, spree+1`), second clean replay (`0 XP`), Overclock (`+5` charges) doubles `>0` XP and leaves charge untouched on `0 XP`.
- `test("boss clear replaces base mission payout, suppresses skipped system/act bonuses, counts as 1 heatmap/order clear, and pays remainder on later genuine solve")`: `alsoRestores: ["m1", "m2"]` grants `250 + 30 XP` / `80 + 10 ◆` + 1 `epic` crate, `spree` increases by `1` (not `2`), `daily.missionsCompleted === 1`, `activityDays[today] === 1`, `systemsBonusAwarded`/`regionsBonusAwarded` absorb skipped completions without `+40/+150` windfalls, and a later genuine clean solve of `"m1"` grants `+45 XP, +15 ◆, +1 spree`.
- `test("failed submit never cracks shields on guided or restored missions, absorbs hit at standard, resets spree at 0 shields, and handles maintenance submit #1")`: `Run` unaffected, `guided` fail preserves shields/spree, `standard` fail with `2` shields leaves `shields=1` & `spree=4`, fail at `0` shields resets `spree=0`, maintenance `Submit #1` failure cracks 1 shield while `Submit #2` pass still counts clean (`+85 XP, +30 ◆, +1 spree`).
- `test("diagnostic scan protects XP/spree without double-dipping mastery upgrade and clears when switching missions or replaying")`: `activateDiagnosticScan` sets `scanActiveFor`, passing grants `60/20` and records `missionId` in `scannedClears`, later un-scanned clean replay grants `0/0` (`scannedClears` blocks double clean payout), `scanActiveFor` never applies to a different `missionId`.
- `test("calendarDaysBetween handles DST 23h/25h days and Cryo Cell auto-saves a 1-day gap while resetting 2+ day gaps")`: assert `calendarDaysBetween("2026-03-07", "2026-03-08") === 1`, `calendarDaysBetween("2026-11-01", "2026-11-02") === 1`, `Cryo Cell` consumes 1 cell on a 2-day calendar delta (1 missed day) and increments `streakDays`, whereas a 3-day delta resets `streakDays = 1`.
- `test("spree crate drops, openSupplyCrate overflow conversion, depot caps, daily orders, and hydrateRpg work cleanly")`: spree drops `common`/`rare`/`epic`/`mythic` at `5/10/15/20/25`, opening `common` at `3/3` shields yields `+20 ◆` overflow, `buyDepotItem` enforces caps (`3` shields, `5` cryo, `5` scans), `claimDailyOrder` updates rewards once, `hydrateRpg` reconstructs XP/Salvage/Bosses/Streaks with `<= 3` capped milestone crates and `spree === 0`.
- `test("diffRpgReward, bossIntegrityPct, and validateRpgState behave accurately")`: `diffRpgReward` detects XP/Salvage/level/crate/shield/badge diffs; `bossIntegrityPct(4, 3, false, false) === 25`, `bossIntegrityPct(4, 4, false, true) === 0`; `validateRpgState` rejects negative `xp` or invalid `avatarId`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/rpg.test.ts`
Expected: FAIL with module `../src/game/rpg` not found.

- [ ] **Step 3: Implement `src/game/rpg.ts`**

Implement every exported constant, type, and pure function strictly matching the spec's Section 5 rules:
- Use `Date.UTC(y, m - 1, d)` inside `calendarDaysBetween` so DST days never drift.
- Keep `localDateKey(nowIso)` using local `Date` `getFullYear()`/`getMonth()`/`getDate()` (zero-padded `YYYY-MM-DD`).
- Keep `hydrateRpg` idempotent when `save.rpg?.retroHydrated` is true, reconstructing completions chronologically by `.at` across campaign and maintenance completions.
- Ensure `diffRpgReward(prevSave, nextSave)` derives `xpGained`, `salvageGained`, `leveledUp`, `newLevel`, `cratesDropped`, `shieldCracked`, `spreeReset`, `cryoSavedStreak`, `bossContained`, `badgesUnlocked`, and `events: RpgEvent[]` cleanly from before/after states.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/rpg.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add src/game/rpg.ts tests/rpg.test.ts
git commit -m "feat(rpg): implement pure RPG progression, economy, streaks, and hydration engine"
```

---

### Task 3: Save Schema Integration, Device Prefs & Synth Audio (`save.ts`, `rpgPrefs.ts`, `rpgAudio.ts`)

**Files:**
- Modify: `src/game/save.ts:1-283`
- Create: `src/game/rpgPrefs.ts`
- Create: `src/game/rpgAudio.ts`
- Test: `tests/rpg-save.test.ts`

**Interfaces:**
- Consumes: `RpgState`, `RpgSubmitContext`, `CrateTier`, `DailyOrderProgress`, `applyCampaignSubmitRpg`, `applyReviewSubmitRpg`, `openSupplyCrate`, `buyDepotItem`, `activateDiagnosticScan`, `claimDailyOrder`, `validateRpgState`, `emptyRpgState` from `./rpg`; `AvatarId` from `../content/avatars`.
- Produces:
  - `src/game/save.ts`: Updated `SaveData` (`rpg?: RpgState`), updated `Action` (optional `rpgContext?: RpgSubmitContext` on `submitted` / `review-submitted`, plus `"rpg-hydrate"`, `"rpg-set-identity"`, `"rpg-open-crate"`, `"rpg-buy-item"`, `"rpg-activate-scan"`, `"rpg-claim-order"`), backward-compatible `parseSave`, and pure `reducer`.
  - `src/game/rpgPrefs.ts`: `type RpgPrefs = { quietHud: boolean; soundEnabled: boolean }`, `loadRpgPrefs(): RpgPrefs`, `storeRpgPrefs(prefs: RpgPrefs): void`.
  - `src/game/rpgAudio.ts`: `type RpgCue = "pass" | "shieldCrack" | "crateOpen" | "levelUp" | "bossDown"`, `playRpgCue(cue: RpgCue, enabled: boolean): void`.

- [ ] **Step 1: Write failing tests in `tests/rpg-save.test.ts`**

- `test("parseSave accepts legacy v1 saves without rpg and validates/round-trips valid rpg saves")`: round-trip valid `rpg`; assert legacy save JSON returns `rpg: undefined`; assert invalid `rpg` patches (`{ xp: -5 }`, `{ avatarId: "elf" }`, `{ crates: [{ id: "1", tier: "legendary", source: "x", earnedAt: "2026-01-01T00:00:00Z" }] }`, `{ scannedClears: "bad" }`) return `null`.
- `test("reducer executes RPG actions, updates rpg on submitted/review-submitted, and clears scanActiveFor on replay")`: test `rpg-hydrate`, `rpg-set-identity` (trims/clamps callsign to 24 chars), `rpg-buy-item`, `rpg-open-crate` (with deterministic `roll: [0, 0]`), `rpg-activate-scan`, `replay` clearing `scanActiveFor`, and `rpg-claim-order`.
- `test("rpgPrefs and rpgAudio are safe in Node SSR without window or AudioContext")`: assert `loadRpgPrefs()` returns `{ quietHud: false, soundEnabled: true }`, `storeRpgPrefs` does not throw, and `playRpgCue("levelUp", true)` does not throw.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/rpg-save.test.ts`
Expected: FAIL (missing `rpgPrefs`/`rpgAudio` and missing RPG reducer actions).

- [ ] **Step 3: Implement `src/game/rpgPrefs.ts`, `src/game/rpgAudio.ts`, and update `src/game/save.ts`**

- In `src/game/save.ts`:
  - Keep `emptySave()` returning `version: 1` without forcing `rpg` (so existing `tests/maintenance.test.ts` & `tests/support.test.ts` assertions remain identical).
  - Keep `review-start`, `review-submitted` early no-op returns BEFORE touching `rpg` so existing duplicate/early-return equality tests pass unchanged.
  - Inside `submitted` and `review-submitted`: call `applyCampaignSubmitRpg` / `applyReviewSubmitRpg` and assign `rpg: nextRpg`.
  - Inside `replay`: clear `scanActiveFor: save.rpg?.scanActiveFor === action.missionId ? null : save.rpg?.scanActiveFor ?? null` if `save.rpg` exists.
  - Inside `parseSave`: if `data.rpg !== undefined`, validate with `validateRpgState(data.rpg)` and return `null` on failure.
- In `src/game/rpgPrefs.ts`: Mirror `src/game/theme.ts` (`outpost.rpgPrefs.v1`) with `typeof window === "undefined"` guards.
- In `src/game/rpgAudio.ts`: Guard `typeof window === "undefined"`, `prefers-reduced-motion: reduce`, and missing `AudioContext`/`webkitAudioContext`; lazily create and resume one shared `AudioContext`, playing soft low-gain (`<= 0.08`) triangle/sine relay chimes.

- [ ] **Step 4: Run tests to verify `rpg-save`, `maintenance`, and `support` all pass**

Run: `npx vitest run tests/rpg-save.test.ts tests/rpg.test.ts tests/maintenance.test.ts tests/support.test.ts`
Expected: PASS (all 4 suites green).

- [ ] **Step 5: Commit**

```bash
git add src/game/save.ts src/game/rpgPrefs.ts src/game/rpgAudio.ts tests/rpg-save.test.ts
git commit -m "feat(rpg): wire RPG state into SaveData v1, device prefs, and synth audio"
```

---

### Task 4: Bespoke Painted-Enamel Frontier Art (`public/art/`)

**Files:**
- Create: `public/art/avatars/*.webp` (6 files: `ridge-mechanic`, `signal-operator`, `cartographer`, `archive-keeper`, `drone-wrangler`, `cryo-tech`)
- Create: `public/art/crates/*.webp` (4 files: `common`, `rare`, `epic`, `mythic`)
- Create: `public/art/items/*.webp` (5 files: `surge-shield`, `overclock-cell`, `cryo-cell`, `diagnostic-scan`, `neural-ration`)
- Create: `public/art/bosses/*.webp` (4 files: `python-crisis`, `js-crisis`, `sql-crisis`, `ts-crisis`)
- Create: `public/art/map-terrain.webp` (1 alpine topographic backdrop)

**Interfaces:**
- Produces: All 20 `.webp` assets referenced verbatim by `src/content/avatars.ts`, `src/content/bosses.ts`, `DepotDialog.tsx`, and `FrontierMap.tsx`.

- [ ] **Step 1: Generate cohesive painted-enamel assets using `image-generator`**

Follow the Section H art brief strictly (mid-century industrial frontier-station illustration, painted matte-enamel plates, slate spruce `#1d2623`/`#2b6a5b`, warm signal amber `#eba640`, gouache-inspired shading; zero text labels, zero fantasy robes/potions, zero purple neon). Invoke `image_generator` in parallel batches for the 6 avatars, 4 crates, 5 gear icons, 4 boss emblems, and 1 muted `16:9` alpine topographic ridge map backdrop.

- [ ] **Step 2: Resize, compress to `.webp`, and visually inspect**

Convert and resize every generated image into `public/art/` using `sips` + `cwebp -q 82`:
- `avatars/*.webp` → `160×160`
- `crates/*.webp` → `160×160`
- `items/*.webp` → `128×128`
- `bosses/*.webp` → `160×160`
- `map-terrain.webp` → `960×540`

Verify sizes and visually inspect sample outputs via `read_file` to confirm consistent painted-enamel look and zero stray artifacts/text. Verify every icon/avatar/crate/boss file is `< 60 KB` and `map-terrain.webp` is `< 120 KB`.

- [ ] **Step 3: Verify file manifest completeness**

Run:
```bash
node -e 'const fs=require("fs"); const files=[
  ..."ridge-mechanic,signal-operator,cartographer,archive-keeper,drone-wrangler,cryo-tech".split(",").map(x=>`public/art/avatars/${x}.webp`),
  ..."common,rare,epic,mythic".split(",").map(x=>`public/art/crates/${x}.webp`),
  ..."surge-shield,overclock-cell,cryo-cell,diagnostic-scan,neural-ration".split(",").map(x=>`public/art/items/${x}.webp`),
  ..."python,js,sql,ts".split(",").map(x=>`public/art/bosses/${x}-crisis.webp`),
  "public/art/map-terrain.webp"
]; for (const f of files){const s=fs.statSync(f).size; if(!s) throw new Error(f); console.log(f, Math.round(s/1024)+"KB");}'
```
Expected: All 20 files exist and pass size budgets.

- [ ] **Step 4: Commit**

```bash
git add public/art
git commit -m "art(rpg): add painted-enamel frontier portraits, crates, gear, boss emblems, and map backdrop"
```

---

### Task 5: Engineer Dossier & Supply Depot / Crates / Orders Dialogs

**Files:**
- Create: `src/components/DossierDialog.tsx`
- Create: `src/components/DepotDialog.tsx`
- Modify: `tests/navigation-ui.test.tsx`

**Interfaces:**
- Consumes: `AVATARS`, `avatarById` (`../content/avatars`), `COMMENDATIONS` (`../content/commendations`), `type Mission` (`../content/parse`), `skillReport` (`../game/rules`), `type Action`, `type SaveData` (`../game/save`), `RpgState`, `levelFromXp`, `rankForLevel`, `activeTitleFor`, `localDateKey`, `dailyOrderStatuses`, `DEPOT_COSTS`, `MAX_SHIELDS`, `MAX_CRYO_CELLS`, `MAX_DIAGNOSTIC_SCANS`, `type CrateOpenResult` (`../game/rpg`).
- Produces:
  - `DossierDialog({ open, save, missions, reviews, onClose, onSaveIdentity }: DossierProps)`
  - `DepotDialog({ open, rpg, dueMaintenanceCount, lastLoot, onClose, onOpenCrate, onBuyItem, onClaimOrder }: DepotProps)`

- [ ] **Step 1: Add SSR tests for `DossierDialog` and `DepotDialog` in `tests/navigation-ui.test.tsx`**

Test assertions:
- `DossierDialog` renders `"Engineer dossier"`, callsign input, all 6 avatar options with explicit `width`/`height`, 84 heatmap cells (`.heatmap-cell`), all 12 commendations, unlocked title equip toggle, and `Demonstrated` / `Retained` counts.
- `DepotDialog` renders `"Supply depot & orders"`, Crates list + `Crack crate` button + loot summary when `lastLoot` is provided, all 4 buyables (`Surge Shield`, `Overclock Cell`, `Cryo Cell`, `Diagnostic Scan`) with exact prices (`40`, `60`, `45`, `35`), dormant `UNIT-04 Neural Ration` Phase-2 seam, and the 3 Daily Orders with `Claim` button when ready.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/navigation-ui.test.tsx`
Expected: FAIL (missing `DossierDialog` and `DepotDialog`).

- [ ] **Step 3: Implement `src/components/DossierDialog.tsx` and `src/components/DepotDialog.tsx`**

- Follow `SkillsDialog.tsx` `<dialog>` pattern (`showModal`/`close` inside `useEffect`, click-backdrop close, `aria-labelledby`, guard `typeof window`).
- Render `<img>` with explicit `width` and `height` and CSS background fallback frame (so broken/unloaded image still looks crisp).
- `DossierDialog`: 12-week heatmap computes 84 trailing local calendar dates using `localDateKey` + `Date.UTC` stepping so SSR works deterministically without browser state.
- `DepotDialog`: Clean 3-section or tabbed layout (`Crates`, `Supply Depot`, `Daily Orders`) with unread badge counts on tabs and zero heavy modal chains.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/navigation-ui.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/DossierDialog.tsx src/components/DepotDialog.tsx tests/navigation-ui.test.tsx
git commit -m "feat(rpg): add DossierDialog and DepotDialog with SSR tests"
```

---

### Task 6: Interactive Visual Frontier Map & Crisis Boss Card

**Files:**
- Create: `src/components/FrontierMap.tsx`
- Create: `src/components/CrisisBossCard.tsx`
- Modify: `src/components/AtlasDialog.tsx:1-368`
- Modify: `tests/navigation-ui.test.tsx`

**Interfaces:**
- Consumes: `type Region`, `type TrackId` (`../content/regions`), `type SystemState` (`../game/rules`), `bossForRegion` (`../content/bosses`), `bossIntegrityPct` (`../game/rpg`), `type RunRecord` (`./Bench`).
- Produces:
  - `FrontierMap({ track, regions, selectedRegion, currentRegion, bossesDefeated, onSelectRegion }: FrontierMapProps)`
  - `CrisisBossCard({ regionId, missionId, run, restored, quiet }: CrisisBossCardProps)`
  - Updated `AtlasDialog` preserving all existing props and adding `Map` / `List` toggle (default `"map"`).

- [ ] **Step 1: Add SSR tests for `FrontierMap`, upgraded `AtlasDialog`, and `CrisisBossCard` in `tests/navigation-ui.test.tsx`**

Test assertions:
- Existing `AtlasDialog` test (`"Station atlas"`, all 24 python acts, JS/SQL/TS track tabs) continues passing unchanged with default `"map"` view (every region's act, name, and summary remain rendered cleanly in accessible SVG/DOM markup and/or region card!).
- New test verifies `AtlasDialog` renders `frontier-map`, `Map` / `List` toggle buttons, `/art/map-terrain.webp` backdrop, and all nodes for Python (`24`), JS (`3`), SQL (`3`), TS (`1`).
- New test verifies `CrisisBossCard` renders `bossForRegion("act1")` threat title, `100%` integrity before run, `25%` after `3/4` passing checks, `0%` (`CONTAINED`) when `restored === true`, and returns `null` when `quiet === true`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/navigation-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/components/FrontierMap.tsx`, `src/components/CrisisBossCard.tsx`, and update `src/components/AtlasDialog.tsx`**

- `FrontierMap`: Renders `/art/map-terrain.webp` behind a responsive SVG route graph (`role="list"` / interactive `<g role="button" tabIndex={0}>` or overlaid accessible HTML node buttons synced to SVG conduits—actually SVG `<g>` or positioned accessible `<button>` nodes inside the `aspect-ratio` map container guarantees crisp keyboard Tab order, focus rings, and text wrapping without SVG text clipping! Use SVG for the connecting conduits + zone labels, and crisp HTML `<button>` nodes positioned at exact percentages!). Include each region's `act`, `name`, and `title={region.summary}` (and remember existing `AtlasDialog` test asserts `expect(pyHtml).toContain(region.summary)` for every region in Python—rendering `region.summary` in an `aria-label` or `.sr-only` / subtitle ensures both Map view and List view keep existing `AtlasDialog` test 100% green!).
- `AtlasDialog`: Add `viewMode: "map" | "list"` (default `"map"`) with `Map` / `List` toggle pills beside the track tabs when `!trimmed`; searching (`trimmed !== ""`) immediately switches to the existing fast search list.
- `CrisisBossCard`: Renders compact painted-enamel crisis banner (`emblemSrc`, `threatName`, `title`, `subtitle`, Threat Integrity meter `0%–100%`, `CONTAINED` badge on pass).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/navigation-ui.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/FrontierMap.tsx src/components/CrisisBossCard.tsx src/components/AtlasDialog.tsx tests/navigation-ui.test.tsx
git commit -m "feat(rpg): add interactive FrontierMap in AtlasDialog and CrisisBossCard"
```

---

### Task 7: Control Room Integration, Non-Blocking Rewards, Quiet HUD & Styles

**Files:**
- Create: `src/components/RpgToasts.tsx`
- Modify: `src/components/Results.tsx:1-40`
- Modify: `src/components/Bench.tsx:27-48,253-338`
- Modify: `src/components/TerminalBench.tsx:134-180`
- Modify: `src/components/Brief.tsx:25-269,272-339`
- Modify: `src/components/Game.tsx:1-688`
- Modify: `src/components/ControlRoomTour.tsx:70-76`
- Modify: `src/styles.css`
- Modify: `tests/navigation-ui.test.tsx`

**Interfaces:**
- Consumes: `RpgState`, `RpgRewardSummary`, `RpgEvent`, `RpgSubmitContext`, `hydrateRpg`, `diffRpgReward`, `levelFromXp`, `rankForLevel`, `activeTitleFor`, `hasUnreadRpgRewards` (`../game/rpg`); `loadRpgPrefs`, `storeRpgPrefs` (`../game/rpgPrefs`); `playRpgCue` (`../game/rpgAudio`); `avatarById` (`../content/avatars`); `DossierDialog`, `DepotDialog`, `CrisisBossCard`, `RpgToasts`.
- Produces: Complete playable RPG integration in `Game` with `Quiet HUD` and `Sound effects` toggles in `ProgressMenu`.

- [ ] **Step 1: Extend `tests/navigation-ui.test.tsx` with integration SSR checks**

Test assertions:
- `Game` renders top-bar `dossier-trigger` (`LVL 1` or hydrated level) and `depot-trigger` (`◆` Salvage, `🛡`, `⚡`, `🔥` pips) and `ProgressMenu` exposes `RPG HUD: Full` and `Sound effects: On` controls.
- `Game` with `initialQuietHud={true}` hides `.dossier-trigger`, `.depot-trigger`, and `.crisis-boss-card` while preserving `track-switcher`, `region-switcher`, `Skills`, `Guide`, and `Progress`.
- `RestoredBanner` renders `.rpg-reward-line` (`+60 XP`, `+20 ◆`) when passed `rpgReward` and omits it when `rpgReward` is null/quiet.
- `Brief` renders `CrisisBossCard` on assessment missions and `"Run diagnostic scan"` button when `diagnosticScans > 0` and not yet scanned/restored.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/navigation-ui.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `RpgToasts.tsx` and wire `Results.tsx`, `Bench.tsx`, `TerminalBench.tsx`, `Brief.tsx`, `ControlRoomTour.tsx`, `Game.tsx`, and `styles.css`**

- **Hydration & Backup Restore (`Game.tsx`):**
  - On mount (via `useEffect`) and immediately after restoring a backup (`ProgressMenu` `load`), if `!save.rpg?.retroHydrated`, dispatch `{ type: "rpg-hydrate", rpg: hydrateRpg(save, missions, reviewMissions) }`.
  - Keep `useRef` tracking previous `save` across submissions so when `submitted` / `review-submitted` updates `save`, an effect (or callback comparing prev vs next) populates `lastReward` for `RestoredBanner`, appends up to `2` `RpgToasts` (auto-dismiss after `4000ms`), and fires `playRpgCue` when `prefs.soundEnabled` and `!prefs.quietHud` (or audio plays whenever `prefs.soundEnabled`, independent of HUD if desired—let `prefs.soundEnabled` govern audio cleanly!).
- **Submitting `rpgContext` (`Game.tsx`):** Compute `RpgSubmitContext` (`missionKind`, `region`, `system`, `isAssessment`, `completesSystem`, `completesRegion`, `dueMaintenanceCount`, `completedTracksCount`, `hasRetainedSkill`, `allCampaignRestored`) right inside `execute()`, `debugPassMission()`, and `debugCompleteRegion()`.
- **Hints & `Diagnostic Scan` (`Brief.tsx`):** When `rpg?.inventory.diagnosticScans > 0` and `!restored` and `rpg.scanActiveFor !== mission.id`, show `"Run diagnostic scan"` button that dispatches `rpg-activate-scan` (and reveals 1 hint if hints remain and aren't locked). `save.hintsRevealed` / `save.solutionsViewed` remain strictly honest for `SkillsDialog`.
- **Tour (`ControlRoomTour.tsx`):** Keep `TOUR_STEPS` length at `5` and existing `data-tour` targets untouched; update Step 5 body/tip slightly to mention Dossier & Depot alongside Support, Skills, and Progress.
- **Styling (`src/styles.css`):** Style top-bar RPG chips, XP progress bar, Dossier modal + 84-day heatmap + badges, Depot modal + Crate reveal banner + Daily Orders, FrontierMap SVG + interactive nodes, CrisisBossCard threat bar, inline `rpg-reward-line`, and `RpgToasts` in Outpost's painted-enamel light (`Day`) and dark (`Night`) shift variables with `@media (prefers-reduced-motion: reduce)` guards and mobile responsiveness (`<= 960px`).

- [ ] **Step 4: Run tests and typecheck**

Run: `npm run typecheck && npx vitest run tests/navigation-ui.test.tsx tests/rpg.test.ts tests/rpg-save.test.ts tests/rpg-content.test.ts tests/maintenance-ui.test.tsx tests/confidence.test.tsx tests/support.test.ts tests/maintenance.test.ts tests/regions.test.ts`
Expected: `tsc --noEmit` exits 0; all 9 suites pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/RpgToasts.tsx src/components/Results.tsx src/components/Bench.tsx src/components/TerminalBench.tsx src/components/Brief.tsx src/components/Game.tsx src/components/ControlRoomTour.tsx src/styles.css tests/navigation-ui.test.tsx
git commit -m "feat(rpg): integrate RPG HUD, rewards, Diagnostic Scan, and Crisis Boss UI"
```

---

### Task 8: Full Verification Gate & Live Browser Inspection

**Files:**
- Verify only (fix any visual or test defects uncovered)

- [ ] **Step 1: Run full fast test suite + production Vite build**

```bash
cd /Users/yirpz/Documents/outpost-rpg && npm run typecheck && npx vitest run --exclude tests/relay-content.test.ts --exclude tests/content.test.ts && npm run build
```
Expected: exit 0 across `typecheck`, all fast vitest suites (`graph.test.ts`, `harness.test.ts`, `js-harness.test.ts`, `ts-harness.test.ts`, `sql-harness.test.ts`, `predict.test.ts`, `regions.test.ts`, `support.test.ts`, `maintenance.test.ts`, `maintenance-ui.test.tsx`, `confidence.test.tsx`, `navigation-ui.test.tsx`, `rpg-content.test.ts`, `rpg.test.ts`, `rpg-save.test.ts`), and `vite build`.

- [ ] **Step 2: Live browser visual & interactive smoke check**

Start a short-lived local `vite preview` server inside `/Users/yirpz/Documents/outpost-rpg`, inspect the live app in both **Day** and **Night** themes (onboarding → complete a mission → verify inline reward, top-bar XP/Salvage/Shields/Spree → open **DossierDialog** → open **DepotDialog** & crack the Welcome Crate → open **AtlasDialog** Frontier Map → switch to an Act Finale to inspect **CrisisBossCard** → toggle **Quiet HUD**), fix any layout/contrast defects found, re-run Step 1 after any edit, and tear down the preview server cleanly.

- [ ] **Step 3: Confirm original repo untouched & clean worktree git status**

```bash
git -C /Users/yirpz/Documents/outpost status --short | wc -l && git -C /Users/yirpz/Documents/outpost-rpg status -sb
```
Expected: `/Users/yirpz/Documents/outpost` remains untouched (`feat/curriculum-pedagogy-depth`), and `/Users/yirpz/Documents/outpost-rpg` is clean on `feat/rpg-experience`.
