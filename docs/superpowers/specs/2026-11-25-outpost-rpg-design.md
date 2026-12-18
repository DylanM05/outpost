# Outpost RPG Experience — Design Specification

**Date:** 2026-11-25
**Status:** Approved
**Repository:** `/Users/yirpz/Documents/outpost` (target branch `feat/rpg-experience` via isolated git worktree off `feat/ux-curriculum-fluency`)

---

## 1. Intent & The Why

Outpost already provides a rigorous, self-hosted coding curriculum: 595 campaign missions across 31 acts and 4 parallel tracks (**Python & Systems**, **JavaScript**, **TypeScript**, **SQL & Databases**), 297 spaced maintenance calls, adaptive scaffolding, honest skill evidence, and in-browser runtimes (Pyodide 3.14, JS Web Worker, TypeScript 5.9, SQLite 3, and v86 Alpine Linux). Today, however, its UI behaves like a quiet technical workbench: completing repairs lights schematic lamps and appends a log line, without the tactile progression, daily momentum, or playful stakes that make platforms like Boot.dev engaging day after day.

This project adds a **full Boot.dev-style RPG layer native to Outpost's Kestrel Ridge frontier-engineering world**, wrapped around the existing three-pane control room (`Brief` | `Bench` | `Plant`).

**Primary North Star:** Maintain an efficient, well-made learning experience. Every RPG mechanic must reinforce proven engineering habits—testing safely with `Run` before deploying with `Submit`, graduating off step-by-step scaffolding, and returning for spaced maintenance—without ever adding friction, grind walls, or distracting bloat to writing code.

No reduced-feature "low-spec fallback" is required: Outpost already runs WASM Python and an emulated x86 Linux VM in the browser, so a React/SVG progression layer and optimized static artwork add negligible overhead. A **Quiet HUD** toggle is provided solely as a focus preference, not for performance.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Core RPG progression:** Experience Points (XP), Levels, Frontier Ranks, Salvage currency (`◆`), **Surge Shields** (armor), and **Clean Sprees** wired directly into `Run` vs. `Submit`.
- **Loot & Economy:** **Supply Crates** (Common, Rare, Epic, Mythic), a **Supply Depot** shop, and a **Field Kit** of purposeful consumables (`Surge Shield`, `Overclock Cell`, `Cryo Cell`, `Diagnostic Scan`).
- **Habit & Identity:** Rotating **Daily Orders**, local-date coding **Streaks**, unlockable **Commendations** (achievements + equippable Dossier titles), a 12-week **Activity Heatmap**, and a customizable **Engineer Dossier** (callsign + painted-enamel portrait).
- **Interactive World & Encounters:** Upgrade `AtlasDialog` with an interactive **Frontier Map** across all 31 acts, and elevate every act's final assessment mission into a solo **Crisis Boss** encounter with a live threat/integrity bar.
- **Craft & Aesthetics:** Custom painted-enamel frontier-engineering art (via image generation, bundled locally in `public/art/`), crisp non-blocking reward feedback, optional low-volume synthesized Web Audio cues, and seamless retroactive hydration for existing v1 saves.

### Non-Goals (Explicitly Deferred)
- **LLM Engineering Tutor (Phase 2):** Deferred per user decision. No model chat, API key entry, local-model client, or Claude Code bridge is built now; only clean UI/inventory seams (a dormant `UNIT-04` companion chassis card / `Neural Ration` placeholder) are reserved.
- **Walkable 2D/3D Overworld:** Rejected after prototyping ([outpost-hub-spike.html](file:///Users/yirpz/.t3/scratch/2026-11-15-i-want-to-start-a-b0f0e847/outpost-hub-spike.html)); walking between rooms slows coding flow without improving learning.
- **Multiplayer / Backend Accounts / Microtransactions:** Outpost stays 100% self-hosted, client-side, and free of real-money hooks.
- **Curriculum Rewrites:** None of the 595 campaign or 297 maintenance Markdown files need schema or prose changes.

### Anti-Goals (Failure Modes to Prevent)
- **Post-mission modal tax:** Never pop a blocking reward modal when a mission passes; `Next mission` must stay a single click away.
- **Progression gates or grind walls:** Never lock acts, tracks, missions, or `Run` behind XP, Levels, Salvage, Streaks, or Crates.
- **Beginner punishment:** Never crack shields or reset sprees on `Run`, on already-restored practice replays, or while playing at `Guided` support.
- **Skill-evidence corruption:** `SkillsDialog`'s `Practiced` / `Demonstrated` / `Retained` verdicts, adaptive support rules, and optional `confidenceLog` must stay strictly honest and uncorrupted by RPG consumables.
- **Aesthetic clash:** Never introduce medieval fantasy wizards or purple cyberpunk neon; everything belongs to Kestrel Ridge's painted-enamel industrial control room.

---

## 3. Approaches Considered

1. **Approach #1 — Full Boot.dev-style RPG layer native to Outpost's world (Selected):**
   Wraps XP, Surge Shields, Sprees, Crates, Depot, Daily Orders, Dossier, Visual Frontier Map, and Crisis Bosses around the existing workbench. Preserves high coding velocity and fits all 31 existing acts naturally.
2. **Approach #2 — RPG layer + Walkable 2D Outpost Hub (Rejected):**
   Tested via a playable 2D canvas spike; confirmed walking between consoles adds navigation friction without adding meaningful gameplay unless the entire curriculum were rebuilt into spatial levels.
3. **Approach #3 — Literal Medieval Fantasy Re-Theme (Rejected):**
   Potions, gems, and Archmages clash directly with 595 authored briefings about reactors, Linux relays, Git archives, and distributed clusters.

---

## 4. Technical & Codebase Constraints

- **Offline / Self-Hosted Static Build:** Zero external font/image CDN calls. All generated images live under `public/art/` and load cleanly under Vite static serving and `deploy/nginx.conf`.
- **Node SSR Test Environment (`vitest`):** `vite.config.ts` runs tests in `environment: "node"`, and `tests/navigation-ui.test.tsx` renders components with `renderToStaticMarkup`. Every new module and UI component must be strictly SSR-safe (guard `window`, `document`, `localStorage`, `AudioContext`, and `matchMedia`).
- **Existing Test & Tour Compatibility:**
  - Preserve `AtlasDialog` title `"Station atlas"`, track tabs, search bar, region/mission navigation, `track-switcher`, `region-switcher`, `"Display shift"`, and `data-tour` attributes (`brief`, `bench-controls`, `mimic-board`, `region-switcher`, `topbar-tools`).
  - Keep `TOUR_STEPS.length === 5` in `src/components/ControlRoomTour.tsx` (we may update Step 5's descriptive copy cleanly if desired without altering step count or `data-tour` targets).
- **Decoupled Save Architecture:** `src/game/save.ts` does not import `src/content` (avoiding circular dependencies and pulling `import.meta.glob` into pure save parsing). Therefore `SaveData` keeps `version: 1` with an optional `rpg?: RpgState` field, `Game.tsx` passes lightweight mission/region context on `submitted` / `review-submitted` actions (with safe fallbacks for direct unit-test calls), and retroactive save hydration runs via an explicit pure function called at app mount / backup load.
- **Device-Local UI Preferences (`src/game/rpgPrefs.ts`):** Following `src/game/theme.ts` (`outpost.theme.v1`), store `{ quietHud: boolean; soundEnabled: boolean }` in `localStorage` under `outpost.rpgPrefs.v1` rather than in `SaveData`, so backup JSON files stay focused on progression and preferences stay device-specific.
- **Git Isolation (Agent call):** `/Users/yirpz/Documents/outpost` currently has uncommitted PR B work on `feat/curriculum-pedagogy-depth` (stacked on `feat/ux-curriculum-fluency`, commit `a85f206`). Verified directly against `a85f206`: all hooks this design relies on (`support`, `confidence`, `SkillsDialog` verdicts, `hintsRevealed`, `solutionsViewed`, `predict`/`terminal` kinds, and `tests/confidence.test.tsx`, `support.test.ts`, `navigation-ui.test.tsx`, `maintenance.test.ts`) are already present in `a85f206`. Do not modify that working tree; build this feature in an isolated git worktree (`feat/rpg-experience`) branched from `feat/ux-curriculum-fluency` (`a85f206`).

---

## 5. Detailed System Design

### A. Progression Engine (`src/game/rpg.ts`)

#### XP Curve & Ranks
Store cumulative integer `rpg.xp >= 0`. Derive `level`, `xpIntoLevel`, `xpToNextLevel`, and `rank` purely from `rpg.xp`:
- Level `1` starts at `0 XP`.
- XP required to advance from level `L` to `L + 1`:
  `xpNeededForLevel(L) = Math.round(100 + (L - 1) * 35 + Math.pow(L - 1, 1.35) * 12)`
  (Level 1→2 is `100 XP`, i.e. 2 clean missions; Level 5→6 is `~345 XP`; Level 20→21 is `~1,405 XP`.)
- **Frontier Ranks** (unlocked automatically by level, overridable by unlocked Commendation titles):
  - Lv 1: `Field Apprentice`
  - Lv 3: `Relay Technician`
  - Lv 6: `Circuit Specialist`
  - Lv 10: `Systems Operator`
  - Lv 15: `Ridge Engineer`
  - Lv 22: `Grid Architect`
  - Lv 30: `Sector Warden`
  - Lv 42: `Master Cartographer`
  - Lv 60: `Chief Outpost Architect`
  - Lv 85+: `Frontier Legend`

#### Payout Rules (Anti-Farming & Learning-Aligned)
Every `submitted` and `review-submitted` pass awards XP and Salvage (`◆`) strictly according to the learner's prior history on that mission, using this table:

| Completion Event | Base XP | Salvage (`◆`) | Clean Spree | Notes |
|---|---|---|---|---|
| First-time campaign pass (clean: Standard/Challenge + 0 hints + 0 solution view, or Diagnostic Scan active) | `60` (`55` predict/terminal) | `20` (`18` predict/terminal) | `+1` | Rewards independent problem solving |
| First-time campaign pass (assisted: Guided, or un-scanned hints/solution viewed) | `40` | `14` | Unchanged | Never punishes learners who need scaffolding |
| Mastery upgrade replay (first clean pass on a mission previously only solved assisted — excludes `scannedClears`) | `+25` | `+10` | `+1` | Encourages coming back without hints; one-time per mission (`Agent call`) |
| Subsequent replay of a mission already granted clean RPG credit | `0` | `0` | Unchanged | Prevents farming Act I easy missions for XP/crates |
| Genuine clear of a previously `viaAssessment`-only mission (clean / assisted) | `+45` / `+25` | `+15` / `+9` | `+1` (if clean) | Uncollected remainder over the `+15/+5` skip credit (`Agent call`) |
| System Online Bonus (completes the last unfinished mission of a `System` for the first time via normal play) | `+40` | `+15` | — | Fires once per system |
| Act Online Bonus (completes the last unfinished mission of a `Region` for the first time via normal play) | `+150` | `+50` + **1 Rare Crate** | — | Fires once per act |
| Crisis Boss (Act Finale `mission.assessment === true`) first clear (clean / assisted) | `250` / `150` | `80` / `50` + **1 Epic Crate** | `+1` (if 0 hints or Diagnostic Scan) | **Replaces** base `60/20` (no double-dip or `+2` Spree jump) (`Agent call`) |
| Auto-restored skipped missions (`alsoRestores` via passing an Act Finale) | `+15` each | `+5` each | Unchanged | Fair credit without inflating Spree or triggering per-system/act bonus windfalls (`Agent call`) |
| Spaced Maintenance Call (clean: `≤ 2` submits + 0 hints, or Diagnostic Scan active) | `85` | `30` | `+1` | Rewards delayed retrieval practice |
| Spaced Maintenance Call (assisted: `≥ 3` submits or un-scanned hints) | `45` | `15` | Unchanged | — |

- **Clarification on Boss clears & `alsoRestores` (`Agent call`):**
  - Passing an Act Finale (`assessment === true`) awards the Boss reward **instead of** the regular `60/20` mission payout (`250 XP / 80 ◆` + 1 Epic Boss Crate when clean or Scan-protected; `150 XP / 50 ◆` + 1 Epic Boss Crate when assisted with hints/solution), and increments Clean Spree at most by `+1` so `spree % 5` crate milestones are never skipped.
  - When a Boss clear triggers `alsoRestores` on skipped prior missions in the act, each skipped mission grants `+15 XP / +5 ◆` (`viaAssessment: true`) and unlocks `system-online`, `act-restored`, and `boss-slayer` commendations, while **suppressing** the `+40/+150` System/Act Online windfall bonuses for those skipped systems/act (recording them in `systemsBonusAwarded` / `regionsBonusAwarded`). If the learner later goes back and genuinely solves one of those `viaAssessment`-only missions, `completions` shows only `viaAssessment: true` history so they earn the exact uncollected remainder (`+45 XP / +15 ◆ / +1 Spree` clean, or `+25 XP / +9 ◆` assisted).
- **Clarification on Diagnostic Scan vs. Mastery Upgrade (`Agent call`):** Passing a mission with an active `Diagnostic Scan` records `missionId` in `rpg.scannedClears`. Because that mission already received full clean RPG XP (`60/20`) and `+1` Spree, a later un-scanned replay still honestly upgrades `SkillsDialog` (`Practiced` → `Demonstrated`) without paying the `+25 XP / +10 ◆ / +1 Spree` Mastery Upgrade a second time.
- **Overclock Cell (`2× XP`):** When `rpg.overclockCharges > 0` and a submission earns `> 0` XP, total XP earned for that submission is doubled (`× 2`) and `overclockCharges` decrements by `1` (charge-based rather than a real-time timer, avoiding time-pressure FOMO).

#### Retroactive Hydration (`hydrateRpg`)
When an existing v1 save loads without `rpg` (or with `rpg.retroHydrated === false`), `hydrateRpg(save, missions, reviewMissions)` computes deterministic starting RPG state from `save.completions` and `save.reviews`:
- Walks all completed campaign missions and maintenance completions to award baseline XP & Salvage (reconstructed cleanly from `viaAssessment`, `support`, `hintsUsed`, `solutionViewed`, `maintenance`), non-skipped System/Act completion bonuses, Boss clear payouts, `activityDays` (from existing completion timestamps), `bossesDefeated`, and unlocked Commendations (`Agent call`: matches live payout rules identically).
- **Streaks & Sprees on adoption (`Agent call`):** Reconstructs `streakDays`, `bestStreak`, and `lastActiveDate` (and `streak-7` commendation if earned) directly from historical `activityDays` dates without consuming Cryo Cells retroactively. Starts `spree` and `bestSpree` at `0`, because legacy v1 saves do not record failed-submit ordering between completions.
- **Capped milestone crates (`Agent call`):** Grants `shields: 2` (`maxShields: 3`), plus `1` Common Welcome Crate for brand-new saves (0 completions), or **instead of** dumping dozens of historical act/boss crates, awards up to `3` milestone crates (`1` Rare if `≥ 5` completions, `1` Epic if `≥ 1` act online, `1` Mythic if `≥ 1` boss defeated) for returning players.
- Sets `retroHydrated: true` so hydration runs strictly once.

---

### B. Run vs. Submit, Surge Shields & Clean Spree

- **`Run` / `Check` is always free:** Testing code in the editor or checking a relay task never damages Surge Shields, never affects Spree, and never increments `save.submits`.
- **Clean Spree (`rpg.spree`, `rpg.bestSpree`):**
  - Clean qualifying passes increment `spree` by `1` and update `bestSpree = Math.max(bestSpree, spree)`.
  - Every `5` Clean Spree steps (`spree % 5 === 0`) drops a **Supply Crate** into `rpg.crates`:
    - `5, 10` (and mod-25 positions `5, 10`): **Common** (at 5) / **Rare** (at 10)
    - `15`: **Rare**
    - `20`: **Epic**
    - `25, 50, 75...`: **Mythic**
    (Formula using `cycle = ((spree - 1) % 25) + 1`: `25 -> mythic`, `20 -> epic`, `10|15 -> rare`, `5 -> common`.)
- **Failed `Submit` & Surge Shields:**
  - Triggered on **any** failed `Submit` for a mission that is **not already restored**, or for an active maintenance call (including `Submit #1` on a maintenance call—since `Run` is always free, a Surge Shield acts as the safety net on `Submit #1` so the `≤ 2 submits` clean window remains intact if `Submit #2` passes, `Agent call`), AND **never while `support === "guided"`** (so beginners experimenting in Guided mode are shielded from armor loss).
  - If `shields > 0`: `shields -= 1`, emits `shield-cracked` feedback event (`Surge Shield cracked — Clean Spree (${spree}) preserved`).
  - If `shields === 0` and `spree > 0`: `spree = 0`, emits `spree-broken` feedback event (`Clean Spree reset — equip a Surge Shield in the Supply Depot`).
  - If `shields === 0` and `spree === 0`: no-op (no negative toast).

---

### C. Supply Crates, Supply Depot & Field Kit

#### Supply Crates (`rpg.crates`)
Up to 4 rarities (`common`, `rare`, `epic`, `mythic`). Opening a crate (`rpg-open-crate`) uses a deterministic-friendly RNG function (accepting an optional `rng = Math.random` argument for unit tests) to roll Salvage and Field Kit gear:

| Crate Tier | Salvage Range (`◆`) | Guaranteed Item Drop | Bonus Drop Chance |
|---|---|---|---|
| **Common** | `20–35` | `1×` Surge Shield (or `+20 ◆` if already at `3/3` shields) | `35%` Cryo Cell or Diagnostic Scan |
| **Rare** | `40–65` | `1×` Overclock Cell (`+5` charges) | `60%` Surge Shield or Cryo Cell |
| **Epic** | `75–110` | `1×` Overclock Cell + `1×` Diagnostic Scan | `75%` Surge Shield or Cryo Cell |
| **Mythic** | `130–180` | `1×` Overclock Cell + `1×` Cryo Cell + `1×` Diagnostic Scan | `+1` Surge Shield (or `+30 ◆` if full) |

*(Agent call: if a Surge Shield drops from a crate when `shields === maxShields`, convert the overflow shield into `+20 ◆` Salvage immediately so crate loot never goes to waste.)*

#### Supply Depot (`DepotDialog.tsx`, `rpg-buy-item`)
Players spend Salvage (`◆`) on 4 active consumables plus view 1 reserved Phase-2 slot:

| Item | Cost | Effect | Cap / Rules |
|---|---|---|---|
| **Surge Shield** | `40 ◆` | Equips `+1` Surge Shield | Max `3` equipped; purchase disabled at `3/3` |
| **Overclock Cell** | `60 ◆` | Adds `+5` charges of `2× XP` | Stacks cleanly (`overclockCharges += 5`) |
| **Cryo Cell** | `45 ◆` | Adds `+1` streak freeze to Field Kit | Max `5` held |
| **Diagnostic Scan** | `35 ◆` | Adds `+1` Seer Stone scan token | Max `5` held |
| **UNIT-04 Neural Ration** | `—` | *Phase-2 Seam (Locked)*: "Reserved for optional AI Engineering Tutor (Local / API Key / Claude Code)" | Visible as standby slot; unbuyable in Phase 1 |

#### Diagnostic Scan Behavior (Pedagogy Guardrail)
- On any un-restored mission or active maintenance call, if `rpg.inventory.diagnosticScans > 0` and `rpg.scanActiveFor !== mission.id`, `Brief.tsx` displays an optional **"Run Diagnostic Scan (1 left)"** button in the Hints section.
- Activating it (`rpg-activate-scan`) spends `1` Diagnostic Scan and sets `rpg.scanActiveFor = mission.id`.
- While active on that mission:
  - Reveals the next locked hint automatically (if any remain unrevealed) and allows viewing hints or the reference solution (`Compare with reference solution`) **without losing full RPG XP or Clean Spree** on that mission!
  - **Crucial honesty rule:** `save.hintsRevealed` and `save.solutionsViewed` still record honestly in `SaveData`, so `SkillsDialog` continues to count hint/solution-assisted passes as `Practiced` rather than `Demonstrated`/`Retained`.
- `rpg.scanActiveFor` clears automatically once the mission is passed or replayed.

---

### D. Daily Orders, Streaks, Commendations & Engineer Dossier

#### Qualifying Completions for Streaks, Heatmap & Daily Orders (`Agent call`)
- **`0 XP / 0 ◆` repeats do NOT farm Streaks, Heatmap, or Orders:** Replaying an already cleanly credited mission (`0 XP`) does **not** increment `activityDays`, `streakDays`, or `DailyOrderProgress` counters—blocking Act I Mission 1 farming.
- **What qualifies:** Every `> 0 XP` completion qualifies: first-time campaign passes, first-time Mastery Upgrades, genuine clears of previously `viaAssessment` missions, and active Spaced Maintenance Call passes (`review-submitted` with `passed: true`). (Endgame grace rule: if all 595 campaign missions are restored, up to `1` clean replay per day counts toward maintaining `streakDays` and `order-checkin` if no maintenance call is due.)
- **AlsoRestores count:** Passing an Act Finale that auto-restores `N` skipped missions increments `missionsCompleted` and `activityDays` by **`1`** (the Boss encounter itself), never `1 + N`.
- **Clean Deploy (`order-clean`) & Endurance (`order-endurance`):** Spaced Maintenance Calls qualify for `order-checkin`, `order-clean` (when solved cleanly at `≤ 2` submits and 0 un-scanned hints), and `order-endurance`. Passes protected by a purchased `Diagnostic Scan` also count toward `order-clean` (while `SkillsDialog` still strictly keeps `0` hints for `Demonstrated`).

#### Streaks (`rpg.streakDays`, `rpg.lastActiveDate`, `rpg.activityDays`)
- Recorded using the player's **local calendar date** (`YYYY-MM-DD`, testable with an injected `now` timestamp).
- Each qualifying completion on a calendar day increments `activityDays[dateKey] = (activityDays[dateKey] ?? 0) + 1` and updates streaks once per day:
  - Same day as `lastActiveDate`: `streakDays` stays unchanged.
  - Exactly `1` calendar day after `lastActiveDate`: `streakDays += 1`.
  - Exactly `2` calendar days after `lastActiveDate` (missed 1 calendar day) AND `inventory.cryoCells > 0`: automatically consumes `1` Cryo Cell, preserves `streakDays += 1`, and emits a `cryo-saved` feedback event.
  - Otherwise: `streakDays = 1`.
  - Updates `bestStreak = Math.max(bestStreak, streakDays)`.

#### Daily Orders (`rpg.daily`)
Three daily objectives generated deterministically from the local `YYYY-MM-DD` date (`rpg.daily = { date, counters, claimed }`, resetting lazily whenever a new day starts or on completion):
1. **Shift Check-In (`order-checkin`):** Finish `1` qualifying repair or maintenance call today → `+40 XP · +20 ◆`.
2. **Clean Deploy (`order-clean`):** Pass `2` qualifying missions cleanly (no un-scanned hints) today → `+60 XP · +30 ◆`.
3. **Retention / Endurance (`order-endurance`):**
   - If the player has `≥ 1` due maintenance call when the day initializes (or completes a maintenance call today): Complete `1` maintenance call today → `+75 XP · +1 Rare Crate`.
   - Otherwise: Complete `3` qualifying missions today (campaign or maintenance) → `+75 XP · +1 Rare Crate`.

Players claim completed orders manually from the **Depot & Orders** dialog (`rpg-claim-order`) so they feel the reward pop (with an unread indicator dot on the top-bar Depot button whenever an order is ready to claim or a crate is waiting).

#### Commendations & Equippable Titles (`src/content/commendations.ts`)
Twelve milestone badges evaluated automatically on completion / crate open / streak update (`rpg.badges: Record<string, string>` storing unlock ISO timestamp):
1. `first-light` — **First Light**: Complete your first repair (Title: *Spark Starter*)
2. `system-online` — **Full Circuit**: Bring an entire outpost system online
3. `act-restored` — **Sector Restored**: Bring every system in any act online (Title: *Sector Responder*)
4. `boss-slayer` — **Crisis Contained**: Defeat your first act Crisis Boss (Title: *Crisis Specialist*)
5. `multi-track` — **Cross-Trained**: Complete missions across 2+ language tracks
6. `polyglot` — **Four-Stack Engineer**: Complete at least one mission in Python, JS, TS, and SQL (Title: *Polyglot Tech*)
7. `sharpshooter-5` — **Steady Hands**: Reach a 5-deploy Clean Spree
8. `sharpshooter-15` — **Zero-Defect Streak**: Reach a 15-deploy Clean Spree (Title: *Precision Operator*)
9. `streak-7` — **Seven-Day Watch**: Maintain a 7-day coding streak
10. `retention-steward` — **Long Memory**: Earn your first `Retained` skill in spaced maintenance (Title: *Retention Steward*)
11. `crate-cracker` — **Supply Scavenger**: Open 5 Supply Crates
12. `level-10` — **Veteran of the Ridge**: Reach Engineer Level 10 (Title: *Ridge Veteran*)

#### Engineer Dossier (`src/components/DossierDialog.tsx`)
Opened by clicking the Engineer chip in the top bar:
- **Identity Header:** Chosen Avatar portrait (`public/art/avatars/*.webp`), editable Callsign (max 24 chars, default `"ENG-07"`), active Rank or equipped unlocked Commendation Title (`rpg-set-identity`), current Level, XP bar, and XP to next level.
- **Service Stats Grid:** Total Repairs, Clean Spree (current / best), Daily Streak (current / best), Bosses Contained, Skills Demonstrated & Retained (read from `skillReport`).
- **12-Week Activity Heatmap:** 84-day CSS grid showing daily mission counts from `rpg.activityDays` (`0`, `1`, `2–3`, `4+` intensity steps).
- **Commendations Shelf:** All 12 badges (unlocked glowing with unlock date + title equip toggle; locked muted with criteria).

---

### E. Interactive Visual Frontier Map (`AtlasDialog.tsx` Upgrade)

- Keep `Station atlas` heading, `⌘K` shortcut, instant live search input (typing switches to the existing fast search results view), track tabs (`Python & Systems`, `JavaScript`, `TypeScript`, `SQL & Databases`), and the right-hand region/systems/missions panel.
- Add a **`Map` / `List`** toggle at the top of the left region pane (defaulting to **`Map`**; persisted in component state and keeping a `List` fallback for rapid scanning):
  - **Map View:** Renders a responsive visual chart backed by `public/art/map-terrain.webp` (subtle muted topographic contour backdrop) with an interactive, keyboard-accessible SVG route network of nodes and power conduits for the selected track:
    - **Python & Systems (`24` regions):** Clean winding alpine elevation path arranged in a readable multi-tier circuit (e.g., 4 rows × 6 nodes with smooth SVG Bezier/orthogonal conduits and elevation zone headers: *Ridge Base I–VI*, *Network & Storage VII–XIV*, *Systems & Kernel XV–XX*, *Cloud & Protocol XXI–XXIV*).
    - **JavaScript (`3` regions), SQL (`3` regions), TypeScript (`1` region):** Clean horizontal node circuits sized to their acts.
  - Each node shows: Act tag (`Act I`, `JS II`, etc.), region name, progress ring/pip count (`3/13`), Boss crown/warning indicator (`bossesDefeated` vs active finale), and crisp state styling (`online` glowing teal, `underway` pulsing amber, `ready` solid ring, `locked` dimmed).
  - Clicking or pressing Enter/Space on any node selects that region in the right-hand detail panel (so clicking `Resume region` or any specific mission works identically to List mode).

---

### F. Solo Crisis Boss Encounters (`src/content/bosses.ts` + `Brief.tsx`)

- Every act finale mission (`mission.assessment === true`) renders a compact **Crisis Boss Card** directly above the briefing inside `Brief.tsx` (hidden when Quiet HUD is enabled):
  - Data source: `src/content/bosses.ts` mapping all 31 `regionId` keys (`act1`..`act31`) to `{ title, threatName, subtitle, track }`, plus track-scoped Crisis Emblem art (`public/art/bosses/{track}-crisis.webp`).
  - **Live Integrity / Threat Bar:**
    - Starts at `100%` (`ACTIVE CRISIS`).
    - When `lastRun?.missionId === mission.id` finishes (`Run` or `Submit`), updates dynamically from `RunResult`:
      - If `result.error` or `result.checks.length === 0`: `100%` (with fault warning).
      - Else: `integrityPct = Math.round(((total - passed) / total) * 100)`.
    - If `isRestored(save, mission.id)` (or `passed === total` on submit): `0%` (`CONTAINED` in teal, showing Boss Crate payout status).
  - Zero alteration to tests, hint unlock threshold (`ASSESSMENT_HINT_THRESHOLD = 2`), or assessment rules.

---

### G. Workspace Chrome, Learning-Efficiency UX, Quiet HUD & Sound

- **Top Bar (`Game.tsx`):**
  - Left (`brand`): Keep `Outpost`, `track-switcher`, and `region-switcher` (`⌘K`) unchanged.
  - Center/Right (`topbar-actions`): Add compact RPG triggers before `Skills` / `Guide` / `Progress`:
    - **Dossier Trigger:** Mini avatar thumbnail + `LVL N` + compact slim XP bar (`title="Open Engineer Dossier"`).
    - **Depot & Orders Trigger:** `◆ {salvage}` + inline compact status chips (`🛡 {shields}/3`, `⚡ {spree}`, `🔥 {streak}d`) + pulsing amber notification dot when `crates.length > 0` or any Daily Order is claimable (`title="Open Supply Depot, Crates & Daily Orders"`).
  - Responsive CSS wraps cleanly under `960px` without squeezing the code editor or terminal panes.
- **Non-Blocking Completion & Toast Feedback:**
  - `RestoredBanner` in `Results.tsx` renders an optional compact single-line `reward` strip below the restored prose (`+60 XP · +20 ◆ · Spree 3/5`, plus inline `Level Up!` or `Crate Dropped → Open Depot` button when triggered), keeping `Next mission` as the primary focus button.
  - A subtle corner **Event Toast** stack (`max 2` visible, auto-dismissing after `4s`, click to dismiss or open Depot/Dossier) announces `Level Up`, `Supply Crate Dropped`, `Surge Shield Cracked`, `Cryo Cell Saved Streak`, and `Commendation Unlocked` without stealing editor focus.
- **Progress Menu Controls (`Game.tsx`):**
  - Add **`RPG HUD: Full / Quiet`** toggle (`Quiet` hides top-bar XP/chips, Crisis Boss card, reward lines, and corner toasts while still recording XP/Salvage/Crates in the background).
  - Add **`Sound effects: On / Off`** toggle.
- **Synthesized Web Audio (`src/game/rpgAudio.ts`):**
  - Default **On** *(Agent call: user requested Boot.dev-style RPG feel without performance cost; synthesized Web Audio uses 0 network assets and respects mute in Progress menu + `prefers-reduced-motion`)*.
  - Lazy-instantiates `AudioContext` strictly inside user-initiated actions; pure no-op in SSR/Node tests or when muted. Subtle painted-enamel relay chimes for: `pass` (clean harmonic blip), `shieldCrack` (muffled metallic ping), `crateOpen` (warm mechanical latch + chime), `levelUp` / `bossDown` (brief 3-note ascending synth chord).

---

### H. Bespoke Art Direction & Pipeline

Generate cohesive artwork during implementation (using `image_generator` / OpenAI or Google image models as user permitted), post-process/compress into `public/art/` (target `< 60 KB` per asset, zero external dependencies), and always wrap `<img>` tags with explicit `width`/`height` and clean inline SVG/CSS fallbacks:
- **Visual Style Brief:** Mid-century industrial frontier-station illustration, painted matte-enamel plates, weathered teal-slate (`#1d2623`, `#2b6a5b`), warm signal amber (`#eba640`), clean vector-inspired gouache shading. **Strict exclusions:** No purple cyberpunk neon, no medieval fantasy robes/swords/potions, no messy photographic noise.
- **Manifest (`public/art/`):**
  - `avatars/` (6 square portraits, `160×160` webp): `ridge-mechanic`, `signal-operator`, `cartographer`, `archive-keeper`, `drone-wrangler`, `cryo-tech`
  - `crates/` (4 crate icons, `160×160` webp): `common`, `rare`, `epic`, `mythic`
  - `items/` (5 gear icons, `128×128` webp): `surge-shield`, `overclock-cell`, `cryo-cell`, `diagnostic-scan`, `neural-ration`
  - `bosses/` (4 crisis emblems, `160×160` webp): `python-crisis`, `js-crisis`, `sql-crisis`, `ts-crisis`
  - `map-terrain.webp` (1 muted wide alpine-ridge topographic station chart, `960×540` webp, low-contrast backdrop behind SVG Frontier Map nodes)

---

### I. Save Schema & Reducer Contracts (`src/game/save.ts` & `src/game/rpg.ts`)

```ts
export type AvatarId =
  | "ridge-mechanic"
  | "signal-operator"
  | "cartographer"
  | "archive-keeper"
  | "drone-wrangler"
  | "cryo-tech";

export type CrateTier = "common" | "rare" | "epic" | "mythic";

export interface SupplyCrate {
  id: string;
  tier: CrateTier;
  source: string;
  earnedAt: string;
}

export interface DailyOrderProgress {
  date: string; // local YYYY-MM-DD
  missionsCompleted: number;
  cleanMissions: number;
  maintenanceCompleted: number;
  enduranceUsesMaintenance: boolean;
  claimed: Record<"checkin" | "clean" | "endurance", boolean>;
}

export interface RpgState {
  retroHydrated: boolean;
  callsign: string;
  avatarId: AvatarId;
  activeTitle: string | null;
  xp: number;
  salvage: number;
  shields: number;
  maxShields: number;
  spree: number;
  bestSpree: number;
  overclockCharges: number;
  inventory: {
    cryoCells: number;
    diagnosticScans: number;
  };
  scanActiveFor: string | null;
  crates: SupplyCrate[];
  cratesOpened: number;
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string | null;
  activityDays: Record<string, number>;
  daily: DailyOrderProgress | null;
  badges: Record<string, string>; // badgeId -> ISO timestamp
  systemsBonusAwarded: string[]; // `${region}:${system}` keys awarded
  regionsBonusAwarded: string[]; // regionId keys awarded
  bossesDefeated: string[]; // assessment missionIds defeated
  masteryUpgraded: string[]; // missionIds already granted replay mastery upgrade
  scannedClears: string[]; // missionIds solved cleanly with Diagnostic Scan protection
}
```

**Reducer & Validation Rules:**
- `SaveData` adds optional `rpg?: RpgState`.
- `parseSave` validates every nested field of `rpg` when present (including `scannedClears`, rejecting invalid types/negatives/malformed crates or non-finite timestamps and returning `null`), while accepting legacy v1 JSON saves with `rpg === undefined`.
- `submitted` and `review-submitted` actions accept an optional `rpgContext?: RpgSubmitContext` (`missionKind`, `region`, `system`, `isAssessment`, `completesSystem`, `completesRegion`, `dueMaintenanceCount`, `allTracksCount`, `hasRetainedSkill`, `allCampaignRestored`). When missing (e.g., direct calls in legacy `tests/maintenance.test.ts` or `tests/support.test.ts`), `save.ts` uses safe defaults so all existing unit tests remain untouched and green.
- **Pure Reducer & UI Feedback Pattern (`Agent call`):** Keep `reducer` 100% pure! `src/game/rpg.ts` exposes pure state-transition functions `applyCampaignSubmitRpg(save, payload)` and `applyReviewSubmitRpg(save, payload)` invoked inside `save.ts`'s `reducer` (so `storeSave` persists the exact state immediately), AND exposes a pure `diffRpgReward(prevSave, nextSave)` helper so `Game.tsx` reliably derives the `RestoredBanner` inline reward line, corner toasts, and sound cues from `(prevSave, nextSave)` transitions without side-channel mutation or storing ephemeral UI toast state in `SaveData`.
- New reducer actions:
  - `{ type: "rpg-hydrate"; rpg: RpgState }`
  - `{ type: "rpg-set-identity"; callsign: string; avatarId: AvatarId; activeTitle: string | null }`
  - `{ type: "rpg-open-crate"; crateId: string; roll?: [number, number] }`
  - `{ type: "rpg-buy-item"; item: "shield" | "overclock" | "cryo" | "scan" }`
  - `{ type: "rpg-activate-scan"; missionId: string }`
  - `{ type: "rpg-claim-order"; orderId: "checkin" | "clean" | "endurance"; now?: string; roll?: [number, number] }`
- **Note on `hintsUnlocked` / `reveal-hint` / `view-solution`:** Keep existing `reveal-hint` and `view-solution` actions unchanged; `Brief.tsx` calls `rpg-activate-scan` (and if hints are locked or hidden, `reveal-hint` automatically reveals 1 hint cleanly when `Diagnostic Scan` is used).

---

### J. Verification Strategy

1. **Automated Unit Tests (`tests/rpg.test.ts`):**
   - XP curve & rank thresholds across Levels 1–100+.
   - Anti-farming: first clean pass (`+60/+20`), first assisted (`+40/+14`), one-time clean upgrade (`+25/+10`), repeat clean replay (`0/0`).
   - Run vs Submit: `Run` never breaks shields/spree; `Guided` failed Submit never breaks shields/spree; Standard/Challenge failed Submit cracks 1 shield (preserving spree) or resets spree when at 0 shields.
   - Spree crate drops at 5/10/15/20/25; overflow shield converts to `+20 ◆`.
   - Diagnostic Scan protects XP & Spree while preserving honest `Practiced` status in `skillReport` / `SkillsDialog`.
   - Local-date streaks & Cryo Cell auto-consumption on a 1-day miss; 2+ day miss resets streak to 1.
   - Daily Orders reset on new local date and payout correctly on `rpg-claim-order`.
   - Retroactive `hydrateRpg` on legacy v1 saves with partial/full completions.
   - `parseSave` round-trips `rpg`, accepts legacy v1 saves without `rpg`, rejects invalid `rpg` payloads.
2. **UI & SSR Tests (`tests/navigation-ui.test.tsx`):**
   - `renderToStaticMarkup` checks for `DossierDialog`, `DepotDialog`, `AtlasDialog` Map/List mode, `Brief` Crisis Boss header + HP bar, `RestoredBanner` inline reward line, and Quiet HUD toggling off RPG chrome.
   - All existing `navigation-ui`, `support`, `maintenance`, `confidence`, and `content` tests stay green.
3. **Full Project Gate:**
   - `npm run typecheck && npm test && npm run build` passes cleanly in the `feat/rpg-experience` worktree, plus live browser smoke verification of the built app (taking screenshots to verify both Day and Night shift aesthetics, Map layout, Dossier, Depot, and Crisis Boss cards).

---

## 6. What's Left to the Builder & Summary of Agent Calls

### Left to the Builder
- Exact CSS layout, animation timings, and visual polish in `src/styles.css` (both Day and Night themes, mobile responsive wrapping).
- Exact copy for flavor text, badge descriptions, and all 31 Crisis Boss titles/subtitles in `src/content/bosses.ts`.
- Image-generation prompts and asset optimization under `public/art/` matching the Section H style brief.
- Web Audio oscillator frequencies, envelopes, and gain levels in `src/game/rpgAudio.ts`.
- Exact SVG node coordinates for the 31 acts in the Frontier Map component (`src/components/FrontierMap.tsx`).

### Summary of Agent Calls Made in This Spec
- **Git worktree isolation:** Branch `feat/rpg-experience` off verified `feat/ux-curriculum-fluency` (`a85f206`) so uncommitted PR B work on `feat/curriculum-pedagogy-depth` remains untouched.
- **Boss & `alsoRestores` economy balance:** Crisis Boss first-clear reward replaces the base mission payout (`250/80` clean or `150/50` assisted, max `+1` Spree); skipped `alsoRestores` missions pay `+15/5` without System/Act bonus windfalls, and genuinely solving a `viaAssessment`-only mission later pays the uncollected remainder (`+45/15` clean or `+25/9` assisted).
- **Anti-farming & qualifying completions:** `0 XP` repeats never advance Streaks, Heatmap, or Daily Orders; active Maintenance Calls and `Diagnostic Scan` clears qualify for Daily Orders; an Act Finale auto-restoring `N` skipped missions counts as `1` Daily Order/Heatmap completion.
- **Retroactive hydration boundaries:** Returning v1 saves get full retroactive XP/Salvage/System/Act/Boss credits, reconstructed historical streaks, `0` initial Spree, and capped milestone crates (up to `3`) instead of historical crate dumps.
- **Beginner shield immunity & Maintenance Submit #1:** Failed `Submit` never cracks Surge Shields or resets Spree at `Guided` support or on already-restored missions; on active Maintenance Calls, failed `Submit #1` does test Surge Shields (preserving Spree while still allowing `Submit #2` to qualify as clean).
- **Diagnostic Scan separation:** Protects RPG XP, Spree, and `order-clean` on that attempt (`scannedClears` prevents double clean payouts on replay), while `save.hintsRevealed` / `save.solutionsViewed` remain honest in `SkillsDialog`.
- **Charge-based Overclock Cells:** Overclock boosts XP (`2×`) for `5` qualifying completions rather than a real-time clock countdown, eliminating artificial rush/FOMO.
- **Save schema & sound defaults:** Kept `SaveData.version === 1` with optional validated `rpg` field, pure reducer transitions (`diffRpgReward` for UI feedback), device-local `Quiet HUD` / `Sound` prefs in `outpost.rpgPrefs.v1`, and synthesized Web Audio cues defaulting **On** with one-click mute.
