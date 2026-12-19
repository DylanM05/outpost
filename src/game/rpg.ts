import { isIndependent } from "./rules";
import { crateFinish, earnedTool, lockerOf, toolPayout, TOOLS, validLocker, type FinishId, type Locker } from "./locker";
import { isAvatarId, type AvatarId } from "../content/avatars";
import { COMMENDATIONS, isCommendationId, titleForCommendation } from "../content/commendations";
import type { Mission, MissionKind, SupportLevel } from "../content/parse";
import { trackOfRegion } from "../content/regions";
import type { Completion, SaveData } from "./save";

type SaveWithRpg = SaveData & { rpg?: RpgState };

export const MAX_SHIELDS = 3;
export const MAX_CRYO_CELLS = 5;
export const MAX_DIAGNOSTIC_SCANS = 5;
export const OVERCLOCK_CHARGES_PER_CELL = 5;
export const SPREE_CRATE_INTERVAL = 5;

export const DEPOT_COSTS = {
  shield: 40,
  overclock: 60,
  cryo: 45,
  scan: 35,
} as const;

export const FRONTIER_RANKS: readonly { minLevel: number; rank: string }[] = [
  { minLevel: 85, rank: "Frontier Legend" },
  { minLevel: 60, rank: "Chief Outpost Architect" },
  { minLevel: 42, rank: "Master Cartographer" },
  { minLevel: 30, rank: "Sector Warden" },
  { minLevel: 22, rank: "Grid Architect" },
  { minLevel: 15, rank: "Ridge Engineer" },
  { minLevel: 10, rank: "Systems Operator" },
  { minLevel: 6, rank: "Circuit Specialist" },
  { minLevel: 3, rank: "Relay Technician" },
  { minLevel: 1, rank: "Field Apprentice" },
];

export type CrateTier = "common" | "rare" | "epic" | "mythic";
export type DepotItemId = keyof typeof DEPOT_COSTS;
export type OrderId = "checkin" | "clean" | "endurance";

export interface SupplyCrate {
  id: string;
  tier: CrateTier;
  source: string;
  earnedAt: string;
}

export interface DailyOrderProgress {
  date: string;
  missionsCompleted: number;
  cleanMissions: number;
  maintenanceCompleted: number;
  enduranceUsesMaintenance: boolean;
  claimed: Record<OrderId, boolean>;
}

export interface LegacyCredit {
  campaignXp: number;
  maintenanceXp: number;
  restorationXp: number;
  salvage: number;
  crates: number;
  dismissed: boolean;
}

export interface RpgState {
  legacyCredit?: LegacyCredit;
  locker?: Locker;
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
  weeklyGoal?: number;
  lastActiveDate: string | null;
  activityDays: Record<string, number>;
  daily: DailyOrderProgress | null;
  badges: Record<string, string>;
  systemsBonusAwarded: string[];
  regionsBonusAwarded: string[];
  bossesDefeated: string[];
  masteryUpgraded: string[];
  scannedClears: string[];
}

export interface RpgSubmitContext {
  missionKind: MissionKind;
  region: string;
  system: string;
  isAssessment: boolean;
  completesSystem: boolean;
  completesRegion: boolean;
  dueMaintenanceCount: number;
  completedTracksCount: number;
  hasRetainedSkill: boolean;
  allCampaignRestored: boolean;
}

export type RewardPanel = "depot" | "dossier" | "locker" | "crates" | "supplies";

export interface RpgEvent {
  kind:
    | "tool-bonus"
    | "tool-unlocked"
    | "orders-ready"
    | "level-up"
    | "crate-dropped"
    | "shield-cracked"
    | "spree-broken"
    | "cryo-saved"
    | "badge-unlocked"
    | "boss-contained";
  title: string;
  detail?: string;
  action?: RewardPanel;
}

export interface RpgRewardSummary {
  xpGained: number;
  salvageGained: number;
  leveledUp: boolean;
  newLevel: number;
  cratesDropped: SupplyCrate[];
  shieldCracked: boolean;
  spreeReset: boolean;
  cryoSavedStreak: boolean;
  bossContained: boolean;
  badgesUnlocked: string[];
  events: RpgEvent[];
}

export interface CrateOpenResult {
  finish?: FinishId;
  crate: SupplyCrate;
  salvage: number;
  items: string[];
  overflowSalvage: number;
}

export function emptyRpgState(withWelcomeCrate = false, nowIso = new Date().toISOString()): RpgState {
  return {
    retroHydrated: false,
    callsign: "ENG-07",
    avatarId: "ridge-mechanic",
    activeTitle: null,
    xp: 0,
    salvage: 0,
    shields: 2,
    maxShields: MAX_SHIELDS,
    spree: 0,
    bestSpree: 0,
    overclockCharges: 0,
    inventory: {
      cryoCells: 0,
      diagnosticScans: 0,
    },
    scanActiveFor: null,
    crates: withWelcomeCrate
      ? [{ id: "welcome-crate", tier: "common", source: "Outpost onboarding supply cache", earnedAt: nowIso }]
      : [],
    cratesOpened: 0,
    streakDays: 0,
    bestStreak: 0,
    lastActiveDate: null,
    activityDays: {},
    daily: null,
    badges: {},
    systemsBonusAwarded: [],
    regionsBonusAwarded: [],
    bossesDefeated: [],
    masteryUpgraded: [],
    scannedClears: [],
  };
}

function cloneRpg(rpg: RpgState): RpgState {
  return {
    ...rpg,
    inventory: { ...rpg.inventory },
    crates: rpg.crates.map((c) => ({ ...c })),
    activityDays: { ...rpg.activityDays },
    daily: rpg.daily ? { ...rpg.daily, claimed: { ...rpg.daily.claimed } } : null,
    badges: { ...rpg.badges },
    systemsBonusAwarded: [...rpg.systemsBonusAwarded],
    regionsBonusAwarded: [...rpg.regionsBonusAwarded],
    bossesDefeated: [...rpg.bossesDefeated],
    masteryUpgraded: [...rpg.masteryUpgraded],
    scannedClears: [...rpg.scannedClears],
  };
}

export function xpNeededForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(100 + (safeLevel - 1) * 35 + Math.pow(safeLevel - 1, 1.35) * 12);
}

export function levelFromXp(xp: number): { level: number; xpIntoLevel: number; xpToNextLevel: number } {
  if (!Number.isFinite(xp)) {
    return { level: 1, xpIntoLevel: 0, xpToNextLevel: xpNeededForLevel(1) };
  }
  let remaining = Math.max(0, Math.floor(xp));
  let level = 1;
  while (true) {
    const needed = xpNeededForLevel(level);
    if (remaining < needed) {
      return { level, xpIntoLevel: remaining, xpToNextLevel: needed };
    }
    remaining -= needed;
    level += 1;
  }
}

export function rankForLevel(level: number): string {
  for (const tier of FRONTIER_RANKS) {
    if (level >= tier.minLevel) return tier.rank;
  }
  return FRONTIER_RANKS[FRONTIER_RANKS.length - 1].rank;
}

export function activeTitleFor(rpg: RpgState): string {
  if (rpg.activeTitle && rpg.badges[rpg.activeTitle]) {
    const unlocked = titleForCommendation(rpg.activeTitle);
    if (unlocked) return unlocked;
  }
  return rankForLevel(levelFromXp(rpg.xp).level);
}

export function localDateKey(nowIso?: string): string {
  const d = nowIso ? new Date(nowIso) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function calendarDaysBetween(fromDateKey: string, toDateKey: string): number {
  const p1 = fromDateKey.split("-").map(Number);
  const p2 = toDateKey.split("-").map(Number);
  if (p1.length !== 3 || p2.length !== 3 || p1.some(Number.isNaN) || p2.some(Number.isNaN)) return 0;
  const utc1 = Date.UTC(p1[0], p1[1] - 1, p1[2]);
  const utc2 = Date.UTC(p2[0], p2[1] - 1, p2[2]);
  return Math.round((utc2 - utc1) / 86_400_000);
}

export function crateTierForSpree(spree: number): CrateTier | null {
  if (spree <= 0 || spree % SPREE_CRATE_INTERVAL !== 0) return null;
  const cycle = ((spree - 1) % 25) + 1;
  if (cycle === 25) return "mythic";
  if (cycle === 20) return "epic";
  if (cycle === 10 || cycle === 15) return "rare";
  return "common";
}

function makeCrateId(rpg: RpgState, tag: string): string {
  return `${tag}-${rpg.cratesOpened + rpg.crates.length + 1}`;
}

function ensureDaily(rpg: RpgState, dateKey: string, dueMaintenanceCount: number): DailyOrderProgress {
  if (rpg.daily && rpg.daily.date === dateKey) {
    if (
      dueMaintenanceCount > 0 &&
      !rpg.daily.enduranceUsesMaintenance &&
      !rpg.daily.claimed.endurance &&
      rpg.daily.missionsCompleted < 3
    ) {
      return { ...rpg.daily, enduranceUsesMaintenance: true };
    }
    return rpg.daily;
  }
  return {
    date: dateKey,
    missionsCompleted: 0,
    cleanMissions: 0,
    maintenanceCompleted: 0,
    enduranceUsesMaintenance: dueMaintenanceCount > 0,
    claimed: { checkin: false, clean: false, endurance: false },
  };
}

function applyStreakAndDaily(
  rpg: RpgState,
  nowIso: string,
  options: { isClean: boolean; isMaintenance: boolean; dueMaintenanceCount: number },
) {
  const dateKey = localDateKey(nowIso);
  rpg.activityDays[dateKey] = (rpg.activityDays[dateKey] ?? 0) + 1;

  if (!rpg.lastActiveDate) {
    rpg.streakDays = 1;
  } else {
    const gap = calendarDaysBetween(rpg.lastActiveDate, dateKey);
    if (gap === 0) {
      if (rpg.streakDays === 0) rpg.streakDays = 1;
    } else if (gap === 1) {
      rpg.streakDays += 1;
    } else if (gap === 2 && rpg.inventory.cryoCells > 0) {
      rpg.inventory.cryoCells -= 1;
      rpg.streakDays += 1;
    } else if (gap > 0) {
      rpg.streakDays = 1;
    }
  }
  if (!rpg.lastActiveDate || calendarDaysBetween(rpg.lastActiveDate, dateKey) >= 0) {
    rpg.lastActiveDate = dateKey;
  }
  rpg.bestStreak = Math.max(rpg.bestStreak, rpg.streakDays);

  const daily = ensureDaily(rpg, dateKey, options.dueMaintenanceCount);
  daily.missionsCompleted += 1;
  if (options.isClean) daily.cleanMissions += 1;
  if (options.isMaintenance) {
    daily.maintenanceCompleted += 1;
    daily.enduranceUsesMaintenance = true;
  }
  rpg.daily = daily;
}

function pushSpreeCrate(rpg: RpgState, nowIso: string) {
  const tier = crateTierForSpree(rpg.spree);
  if (!tier) return;
  rpg.crates.push({
    id: makeCrateId(rpg, `spree-${rpg.spree}`),
    tier,
    source: `${rpg.spree}-deploy Clean Spree`,
    earnedAt: nowIso,
  });
}

export function evaluateCommendations(
  rpg: RpgState,
  ctx: { completedMissions: number; completedTracksCount: number; hasRetainedSkill: boolean },
  nowIso: string,
): Record<string, string> {
  const badges = { ...rpg.badges };
  const grant = (id: string) => {
    if (!badges[id] && isCommendationId(id)) badges[id] = nowIso;
  };
  if (ctx.completedMissions >= 1) grant("first-light");
  if (rpg.systemsBonusAwarded.length >= 1) grant("system-online");
  if (rpg.regionsBonusAwarded.length >= 1) grant("act-restored");
  if (rpg.bossesDefeated.length >= 1) grant("boss-slayer");
  if (ctx.completedTracksCount >= 2) grant("multi-track");
  if (ctx.completedTracksCount >= 4) grant("polyglot");
  if (rpg.bestSpree >= 5) grant("sharpshooter-5");
  if (rpg.bestSpree >= 15) grant("sharpshooter-15");
  if (rpg.bestStreak >= 7) grant("streak-7");
  if (ctx.hasRetainedSkill) grant("retention-steward");
  if (rpg.cratesOpened >= 5) grant("crate-cracker");
  if (levelFromXp(rpg.xp).level >= 10) grant("level-10");
  return badges;
}

function handleFailedSubmit(rpg: RpgState, support: SupportLevel, alreadyRestored: boolean): RpgState {
  if (alreadyRestored || support === "guided") return rpg;
  if (rpg.shields > 0) {
    rpg.shields -= 1;
  } else if (rpg.spree > 0) {
    rpg.spree = 0;
  }
  return rpg;
}

export function hasCleanCredit(rpg: RpgState, missionId: string, prior: Completion[], kind?: MissionKind): boolean {
  return prior.some((c) => isIndependent(c, kind && { kind })) ||
    rpg.masteryUpgraded.includes(missionId) ||
    rpg.scannedClears.includes(missionId);
}

export function applyCampaignSubmitRpg(
  prevSave: SaveWithRpg,
  payload: {
    missionId: string;
    passed: boolean;
    support: SupportLevel;
    alsoRestores: string[];
    // Restored by this submission without XP of their own.
    unrewarded?: string[];
    noHelp?: boolean;
    solutionViewed?: boolean;
    now: string;
    context?: RpgSubmitContext;
  },
): RpgState {
  const rpg = prevSave.rpg ? cloneRpg(prevSave.rpg) : emptyRpgState(false, payload.now);
  const prior = prevSave.completions[payload.missionId] ?? [];
  const hadGenuine = prior.some((c) => !c.viaAssessment);

  if (!payload.passed) {
    return handleFailedSubmit(rpg, payload.support, prior.length > 0);
  }

  const ctx: RpgSubmitContext = payload.context ?? {
    missionKind: "code",
    region: "act1",
    system: "System",
    isAssessment: false,
    completesSystem: false,
    completesRegion: false,
    dueMaintenanceCount: 0,
    completedTracksCount: 1,
    hasRetainedSkill: false,
    allCampaignRestored: false,
  };

  const scanProtected = !payload.noHelp && rpg.scanActiveFor === payload.missionId;
  const hintsUsed = prevSave.hintsRevealed[payload.missionId] ?? 0;
  const solutionViewed = Boolean(payload.solutionViewed || prevSave.solutionsViewed?.[payload.missionId]);
  const isClean = (payload.support !== "guided" || ctx.missionKind === "terminal") && ((hintsUsed === 0 && !solutionViewed) || scanProtected);
  const hadCleanCredit = hasCleanCredit(rpg, payload.missionId, prior, ctx.missionKind);
  const hadViaAssessmentOnly = prior.length > 0 && !hadGenuine;

  let baseXp = 0;
  let baseSalvage = 0;
  let advancesSpree = false;

  if (ctx.isAssessment && !hadGenuine) {
    baseXp = isClean ? 250 : 150;
    baseSalvage = isClean ? 80 : 50;
    advancesSpree = isClean;
    if (!rpg.bossesDefeated.includes(payload.missionId)) {
      rpg.bossesDefeated.push(payload.missionId);
    }
    rpg.crates.push({
      id: makeCrateId(rpg, `boss-${ctx.region}`),
      tier: "epic",
      source: `Crisis contained (${ctx.region})`,
      earnedAt: payload.now,
    });
  } else if (prior.length === 0) {
    if (isClean) {
      baseXp = ctx.missionKind === "code" ? 60 : 55;
      baseSalvage = ctx.missionKind === "code" ? 20 : 18;
      advancesSpree = true;
    } else {
      baseXp = 40;
      baseSalvage = 14;
    }
  } else if (hadViaAssessmentOnly) {
    baseXp = isClean ? 45 : 25;
    baseSalvage = isClean ? 15 : 9;
    advancesSpree = isClean;
  } else if (!hadCleanCredit && isClean && !scanProtected) {
    baseXp = 25;
    baseSalvage = 10;
    advancesSpree = true;
    rpg.masteryUpgraded.push(payload.missionId);
  }

  if (scanProtected) {
    rpg.scanActiveFor = null;
    if (!rpg.scannedClears.includes(payload.missionId)) {
      rpg.scannedClears.push(payload.missionId);
    }
  }

  // Skipped missions restored alongside an Act Finale
  const newlyRestoredCount = payload.alsoRestores.filter((id) =>
    !(prevSave.completions[id]?.length > 0) && !payload.unrewarded?.includes(id)).length;
  baseXp += newlyRestoredCount * 15;
  baseSalvage += newlyRestoredCount * 5;

  const sysKey = `${ctx.region}:${ctx.system}`;
  const skippedSystemsViaBoss = ctx.isAssessment && newlyRestoredCount > 0;

  if (skippedSystemsViaBoss) {
    // Suppress windfall XP/crates for skipped systems & act while crediting completion badges
    if (!rpg.systemsBonusAwarded.includes(sysKey)) rpg.systemsBonusAwarded.push(sysKey);
    if (!rpg.regionsBonusAwarded.includes(ctx.region)) rpg.regionsBonusAwarded.push(ctx.region);
  } else {
    if (ctx.completesSystem && !rpg.systemsBonusAwarded.includes(sysKey)) {
      rpg.systemsBonusAwarded.push(sysKey);
      baseXp += 40;
      baseSalvage += 15;
    }
    if (ctx.completesRegion && !rpg.regionsBonusAwarded.includes(ctx.region)) {
      rpg.regionsBonusAwarded.push(ctx.region);
      baseXp += 150;
      baseSalvage += 50;
      rpg.crates.push({
        id: makeCrateId(rpg, `act-${ctx.region}`),
        tier: "rare",
        source: `Sector online (${ctx.region})`,
        earnedAt: payload.now,
      });
    }
  }

  if (baseXp > 0 && rpg.overclockCharges > 0) {
    baseXp *= 2;
    rpg.overclockCharges -= 1;
  }

  const tool = earnedTool(rpg, false, !hadGenuine, advancesSpree);
  rpg.xp += baseXp + (tool?.xp ?? 0);
  rpg.salvage += baseSalvage + (tool?.salvage ?? 0);

  if (advancesSpree) {
    rpg.spree += 1;
    rpg.bestSpree = Math.max(rpg.bestSpree, rpg.spree);
    pushSpreeCrate(rpg, payload.now);
  }

  const todayKey = localDateKey(payload.now);
  const endgameGrace =
    baseXp === 0 &&
    ctx.allCampaignRestored &&
    ctx.dueMaintenanceCount === 0 &&
    isClean &&
    rpg.lastActiveDate !== todayKey;

  if (baseXp > 0 || endgameGrace) {
    applyStreakAndDaily(rpg, payload.now, {
      isClean,
      isMaintenance: false,
      dueMaintenanceCount: ctx.dueMaintenanceCount,
    });
  }

  const completedMissions = new Set([...Object.keys(prevSave.completions), payload.missionId, ...payload.alsoRestores]).size;
  rpg.badges = evaluateCommendations(
    rpg,
    {
      completedMissions,
      completedTracksCount: ctx.completedTracksCount,
      hasRetainedSkill: ctx.hasRetainedSkill,
    },
    payload.now,
  );

  return rpg;
}

export function applyReviewSubmitRpg(
  prevSave: SaveWithRpg,
  payload: {
    skill: string;
    missionId: string;
    round: number;
    passed: boolean;
    now: string;
    context?: RpgSubmitContext;
  },
): RpgState {
  const rpg = prevSave.rpg ? cloneRpg(prevSave.rpg) : emptyRpgState(false, payload.now);
  if (!payload.passed) {
    return handleFailedSubmit(rpg, "challenge", false);
  }

  const submits = (prevSave.submits[payload.missionId] ?? 0) + 1;
  const hintsUsed = prevSave.hintsRevealed[payload.missionId] ?? 0;
  const scanProtected = rpg.scanActiveFor === payload.missionId;
  const isClean = (hintsUsed === 0 && submits <= 2) || scanProtected;

  if (scanProtected) {
    rpg.scanActiveFor = null;
    if (!rpg.scannedClears.includes(payload.missionId)) {
      rpg.scannedClears.push(payload.missionId);
    }
  }

  let xpGain = isClean ? 85 : 45;
  const salvageGain = isClean ? 30 : 15;
  if (rpg.overclockCharges > 0) {
    xpGain *= 2;
    rpg.overclockCharges -= 1;
  }

  const tool = earnedTool(rpg, true, false, isClean);
  rpg.xp += xpGain + (tool?.xp ?? 0);
  rpg.salvage += salvageGain;

  if (isClean) {
    rpg.spree += 1;
    rpg.bestSpree = Math.max(rpg.bestSpree, rpg.spree);
    pushSpreeCrate(rpg, payload.now);
  }

  const ctx = payload.context;
  applyStreakAndDaily(rpg, payload.now, {
    isClean,
    isMaintenance: true,
    dueMaintenanceCount: ctx?.dueMaintenanceCount ?? 1,
  });

  const completedMissions = new Set([...Object.keys(prevSave.completions), payload.missionId]).size;
  rpg.badges = evaluateCommendations(
    rpg,
    {
      completedMissions,
      completedTracksCount: ctx?.completedTracksCount ?? 1,
      hasRetainedSkill: ctx?.hasRetainedSkill ?? false,
    },
    payload.now,
  );

  return rpg;
}

export function openSupplyCrate(
  rpg: RpgState,
  crateId: string,
  rng: () => number = Math.random,
  fixedRolls?: [number, number],
): { nextRpg: RpgState; loot: CrateOpenResult } | null {
  const idx = rpg.crates.findIndex((c) => c.id === crateId);
  if (idx === -1) return null;

  const next = cloneRpg(rpg);
  const [crate] = next.crates.splice(idx, 1);
  const r0 = fixedRolls?.[0] ?? rng();
  const r1 = fixedRolls?.[1] ?? rng();

  const ranges: Record<CrateTier, [number, number]> = {
    common: [20, 35],
    rare: [40, 65],
    epic: [75, 110],
    mythic: [130, 180],
  };
  const [minS, maxS] = ranges[crate.tier];
  const salvage = minS + Math.floor(Math.min(0.9999, Math.max(0, r0)) * (maxS - minS + 1));
  let overflowSalvage = 0;
  const items: string[] = [];

  const grantShield = (overflowAmt: number) => {
    if (next.shields < next.maxShields) {
      next.shields += 1;
      items.push("Surge Shield (+1)");
    } else {
      overflowSalvage += overflowAmt;
      items.push(`Shield overflow (+${overflowAmt} ◆)`);
    }
  };

  const grantCryo = () => {
    if (next.inventory.cryoCells < MAX_CRYO_CELLS) {
      next.inventory.cryoCells += 1;
      items.push("Cryo Cell");
      return true;
    }
    return false;
  };

  const grantScan = () => {
    if (next.inventory.diagnosticScans < MAX_DIAGNOSTIC_SCANS) {
      next.inventory.diagnosticScans += 1;
      items.push("Diagnostic Scan");
      return true;
    }
    return false;
  };

  if (crate.tier === "common") {
    grantShield(20);
    if (r1 < 0.35) {
      if (!grantCryo()) grantScan();
    }
  } else if (crate.tier === "rare") {
    next.overclockCharges += OVERCLOCK_CHARGES_PER_CELL;
    items.push(`Overclock Cell (+${OVERCLOCK_CHARGES_PER_CELL} charges)`);
    if (r1 < 0.6) {
      if (r1 < 0.3) grantShield(20);
      else if (!grantCryo()) grantShield(20);
    }
  } else if (crate.tier === "epic") {
    next.overclockCharges += OVERCLOCK_CHARGES_PER_CELL;
    items.push(`Overclock Cell (+${OVERCLOCK_CHARGES_PER_CELL} charges)`);
    if (!grantScan()) {
      overflowSalvage += 20;
      items.push("Scan overflow (+20 ◆)");
    }
    if (r1 < 0.75) {
      if (r1 < 0.38) grantShield(20);
      else grantCryo();
    }
  } else {
    next.overclockCharges += OVERCLOCK_CHARGES_PER_CELL;
    items.push(`Overclock Cell (+${OVERCLOCK_CHARGES_PER_CELL} charges)`);
    if (!grantCryo()) {
      overflowSalvage += 20;
      items.push("Cryo overflow (+20 ◆)");
    }
    if (!grantScan()) {
      overflowSalvage += 20;
      items.push("Scan overflow (+20 ◆)");
    }
    grantShield(30);
  }

  const awardsFinish = crate.tier === "epic" || crate.tier === "mythic";
  const finish = awardsFinish ? crateFinish(next) : undefined;
  if (awardsFinish) {
    if (finish) {
      const locker = lockerOf(next);
      next.locker = { ...locker, owned: [...locker.owned, finish.id] };
      items.push(`${finish.name} finish unlocked`);
    } else {
      overflowSalvage += 50;
      items.push("Finish collection complete (+50 ◆)");
    }
  }

  next.salvage += salvage + overflowSalvage;
  next.cratesOpened += 1;
  if (next.cratesOpened >= 5 && !next.badges["crate-cracker"]) {
    next.badges["crate-cracker"] = crate.earnedAt;
  }

  return {
    nextRpg: next,
    loot: { crate, salvage, items, overflowSalvage, finish: finish?.id },
  };
}

export function buyDepotItem(rpg: RpgState, item: DepotItemId): RpgState | null {
  const cost = DEPOT_COSTS[item];
  if (rpg.salvage < cost) return null;

  const next = cloneRpg(rpg);
  if (item === "shield") {
    if (next.shields >= next.maxShields) return null;
    next.shields += 1;
  } else if (item === "overclock") {
    next.overclockCharges += OVERCLOCK_CHARGES_PER_CELL;
  } else if (item === "cryo") {
    if (next.inventory.cryoCells >= MAX_CRYO_CELLS) return null;
    next.inventory.cryoCells += 1;
  } else if (item === "scan") {
    if (next.inventory.diagnosticScans >= MAX_DIAGNOSTIC_SCANS) return null;
    next.inventory.diagnosticScans += 1;
  }
  next.salvage -= cost;
  return next;
}

export function activateDiagnosticScan(rpg: RpgState, missionId: string): RpgState | null {
  if (rpg.inventory.diagnosticScans <= 0 || rpg.scanActiveFor === missionId) return null;
  const next = cloneRpg(rpg);
  next.inventory.diagnosticScans -= 1;
  next.scanActiveFor = missionId;
  return next;
}

export function dailyOrderStatuses(
  rpg: RpgState,
  dueMaintenanceCount: number,
  nowIso?: string,
) {
  return orderStatuses(ensureDaily(rpg, localDateKey(nowIso), dueMaintenanceCount));
}

function orderStatuses(daily: DailyOrderProgress): Array<{ id: OrderId; label: string; progress: number; target: number; rewardText: string; complete: boolean; claimed: boolean }> {
  const endTarget = daily.enduranceUsesMaintenance ? 1 : 3;
  const endProg = daily.enduranceUsesMaintenance ? daily.maintenanceCompleted : daily.missionsCompleted;

  return [
    {
      id: "checkin",
      label: "Shift Check-In: Finish 1 repair or maintenance call today",
      progress: Math.min(1, daily.missionsCompleted),
      target: 1,
      rewardText: "+40 XP · +20 ◆",
      complete: daily.missionsCompleted >= 1,
      claimed: daily.claimed.checkin,
    },
    {
      id: "clean",
      label: "Clean Deploy: Earn 2 clean clears on Standard, Challenge or maintenance calls",
      progress: Math.min(2, daily.cleanMissions),
      target: 2,
      rewardText: "+60 XP · +30 ◆",
      complete: daily.cleanMissions >= 2,
      claimed: daily.claimed.clean,
    },
    {
      id: "endurance",
      label: daily.enduranceUsesMaintenance
        ? "Retention Watch: Complete 1 spaced maintenance call today"
        : "Field Endurance: Complete 3 missions today",
      progress: Math.min(endTarget, endProg),
      target: endTarget,
      rewardText: "+75 XP · +1 Rare Crate",
      complete: endProg >= endTarget,
      claimed: daily.claimed.endurance,
    },
  ];
}

export function claimDailyOrder(
  rpg: RpgState,
  orderId: OrderId,
  nowIso: string,
  dueMaintenanceCount = 0,
): RpgState | null {
  const statuses = dailyOrderStatuses(rpg, dueMaintenanceCount, nowIso);
  const target = statuses.find((o) => o.id === orderId);
  if (!target || !target.complete || target.claimed) return null;

  const next = cloneRpg(rpg);
  const dateKey = localDateKey(nowIso);
  const daily = ensureDaily(next, dateKey, dueMaintenanceCount);
  daily.claimed[orderId] = true;
  next.daily = daily;

  if (orderId === "checkin") {
    next.xp += 40;
    next.salvage += 20;
  } else if (orderId === "clean") {
    next.xp += 60;
    next.salvage += 30;
  } else {
    next.xp += 75;
    next.crates.push({
      id: makeCrateId(next, `order-${dateKey}`),
      tier: "rare",
      source: "Daily Order completion",
      earnedAt: nowIso,
    });
  }
  if (levelFromXp(next.xp).level >= 10 && !next.badges["level-10"]) {
    next.badges["level-10"] = nowIso;
  }
  return next;
}

export function hydrateRpg(
  save: SaveWithRpg,
  catalog: Mission[],
  reviews: Mission[],
  nowIso = new Date().toISOString(),
): RpgState {
  if (save.rpg?.retroHydrated) return cloneRpg(save.rpg);

  const rpg = emptyRpgState(false, nowIso);
  if (save.rpg) {
    rpg.callsign = save.rpg.callsign;
    rpg.weeklyGoal = save.rpg.weeklyGoal;
    rpg.avatarId = save.rpg.avatarId;
    rpg.activeTitle = save.rpg.activeTitle;
    rpg.overclockCharges = save.rpg.overclockCharges;
    rpg.inventory = { ...save.rpg.inventory };
    rpg.scanActiveFor = save.rpg.scanActiveFor;
    rpg.cratesOpened = save.rpg.cratesOpened;
    rpg.daily = save.rpg.daily ? { ...save.rpg.daily, claimed: { ...save.rpg.daily.claimed } } : null;
    rpg.scannedClears = [...save.rpg.scannedClears];
  }
  const byId = new Map<string, Mission>([...catalog, ...reviews].map((m) => [m.id, m]));
  const totalCompletions = Object.entries(save.completions).filter(([id, entries]) => byId.has(id) && entries.length > 0).length;
  let maintenanceXp = 0;

  // Build system and region mission lists from campaign catalog
  const systemMissions = new Map<string, string[]>();
  const regionMissions = new Map<string, string[]>();
  for (const m of catalog) {
    const sk = `${m.region}:${m.system}`;
    systemMissions.set(sk, [...(systemMissions.get(sk) ?? []), m.id]);
    regionMissions.set(m.region, [...(regionMissions.get(m.region) ?? []), m.id]);
  }

  // Chronological replay of genuine vs assessment completions
  type EventRow = { missionId: string; c: Completion };
  const rows: EventRow[] = [];
  for (const [missionId, list] of Object.entries(save.completions)) {
    for (const c of list) rows.push({ missionId, c });
  }
  rows.sort((a, b) => a.c.at.localeCompare(b.c.at));

  const genuineSeen = new Set<string>();
  const cleanSeen = new Set<string>();
  const viaAssessmentSeen = new Set<string>();
  const skippedRegions = new Set<string>();
  const tracksTouched = new Set<string>();
  let latestCompletionAt = nowIso;

  for (const { missionId, c } of rows) {
    const m = byId.get(missionId);
    if (!m) continue;
    latestCompletionAt = c.at;

    if (c.maintenance || m.reviewSkill) {
      const prerequisite = m.prerequisite && byId.get(m.prerequisite);
      if (prerequisite) tracksTouched.add(trackOfRegion(prerequisite.region));
      const isClean = !c.solutionViewed && c.hintsUsed === 0 && c.submits <= 2;
      const reward = isClean ? 85 : 45;
      maintenanceXp += reward;
      rpg.xp += reward;
      rpg.salvage += isClean ? 30 : 15;
      const dKey = localDateKey(c.at);
      rpg.activityDays[dKey] = (rpg.activityDays[dKey] ?? 0) + 1;
      continue;
    }

    tracksTouched.add(trackOfRegion(m.region));

    if (c.viaAssessment) {
      if (!genuineSeen.has(missionId) && !viaAssessmentSeen.has(missionId)) {
        viaAssessmentSeen.add(missionId);
        skippedRegions.add(m.region);
        rpg.xp += 15;
        rpg.salvage += 5;
      }
      continue;
    }

    const isClean = isIndependent(c, m);
    const dKey = localDateKey(c.at);
    const hadGenuine = genuineSeen.has(missionId);

    if (m.assessment && !hadGenuine) {
      rpg.xp += isClean ? 250 : 150;
      rpg.salvage += isClean ? 80 : 50;
      if (!rpg.bossesDefeated.includes(missionId)) rpg.bossesDefeated.push(missionId);
      rpg.activityDays[dKey] = (rpg.activityDays[dKey] ?? 0) + 1;
    } else if (!hadGenuine && !viaAssessmentSeen.has(missionId)) {
      rpg.xp += isClean ? (m.kind === "code" ? 60 : 55) : 40;
      rpg.salvage += isClean ? (m.kind === "code" ? 20 : 18) : 14;
      rpg.activityDays[dKey] = (rpg.activityDays[dKey] ?? 0) + 1;
    } else if (!hadGenuine && viaAssessmentSeen.has(missionId)) {
      rpg.xp += isClean ? 45 : 25;
      rpg.salvage += isClean ? 15 : 9;
      rpg.activityDays[dKey] = (rpg.activityDays[dKey] ?? 0) + 1;
    } else if (!cleanSeen.has(missionId) && isClean) {
      rpg.xp += 25;
      rpg.salvage += 10;
      rpg.masteryUpgraded.push(missionId);
      rpg.activityDays[dKey] = (rpg.activityDays[dKey] ?? 0) + 1;
    }

    genuineSeen.add(missionId);
    if (isClean) cleanSeen.add(missionId);
  }

  const missionXp = rpg.xp;
  // System & Act bonuses for systems/regions genuinely completed (or mark skipped ones)
  let regionsOnlineCount = 0;
  for (const [sk, ids] of systemMissions.entries()) {
    const allRestored = ids.length > 0 && ids.every((id) => (save.completions[id]?.length ?? 0) > 0);
    if (!allRestored) continue;
    const skipped = ids.some((id) => {
      const mission = byId.get(id);
      return viaAssessmentSeen.has(id) || (mission?.assessment && skippedRegions.has(mission.region));
    });
    if (!rpg.systemsBonusAwarded.includes(sk)) rpg.systemsBonusAwarded.push(sk);
    if (!skipped) {
      rpg.xp += 40;
      rpg.salvage += 15;
    }
  }
  for (const [reg, ids] of regionMissions.entries()) {
    const allRestored = ids.length > 0 && ids.every((id) => (save.completions[id]?.length ?? 0) > 0);
    if (!allRestored) continue;
    regionsOnlineCount += 1;
    if (!rpg.regionsBonusAwarded.includes(reg)) rpg.regionsBonusAwarded.push(reg);
    if (!skippedRegions.has(reg)) {
      rpg.xp += 150;
      rpg.salvage += 50;
    }
  }

  // Reconstruct historical streaks from unique local dates
  const dates = Object.keys(rpg.activityDays).sort();
  let runStreak = 0;
  let bestStreak = 0;
  for (let i = 0; i < dates.length; i++) {
    if (i === 0 || calendarDaysBetween(dates[i - 1], dates[i]) === 1) {
      runStreak += 1;
    } else {
      runStreak = 1;
    }
    bestStreak = Math.max(bestStreak, runStreak);
  }
  rpg.streakDays = runStreak;
  rpg.bestStreak = bestStreak;
  rpg.lastActiveDate = dates.at(-1) ?? null;
  rpg.spree = 0;
  rpg.bestSpree = 0;
  rpg.shields = 2;
  rpg.maxShields = MAX_SHIELDS;

  if (totalCompletions >= 5) {
    rpg.crates.push({ id: "milestone-5", tier: "rare", source: "Returning engineer milestone", earnedAt: nowIso });
  }
  if (regionsOnlineCount >= 1) {
    rpg.crates.push({ id: "milestone-act", tier: "epic", source: "Sector restoration milestone", earnedAt: nowIso });
  }
  if (rpg.bossesDefeated.length >= 1) {
    rpg.crates.push({ id: "milestone-boss", tier: "mythic", source: "Crisis containment milestone", earnedAt: nowIso });
  }
  if (!rpg.crates.length && !rpg.cratesOpened) {
    rpg.crates.push({ id: "welcome-crate", tier: "common", source: "Outpost onboarding supply cache", earnedAt: nowIso });
  }
  if (missionXp > 0) {
    rpg.legacyCredit = {
      campaignXp: missionXp - maintenanceXp,
      maintenanceXp,
      restorationXp: rpg.xp - missionXp,
      salvage: rpg.salvage,
      crates: rpg.crates.length,
      dismissed: false,
    };
  }

  const hasRetainedSkill = Object.values(save.reviews).some((r) => Boolean(r?.retainedAt));
  rpg.badges = evaluateCommendations(
    rpg,
    {
      completedMissions: totalCompletions,
      completedTracksCount: tracksTouched.size,
      hasRetainedSkill,
    },
    latestCompletionAt,
  );
  if (rpg.cratesOpened >= 5 && !rpg.badges["crate-cracker"]) {
    rpg.badges["crate-cracker"] = save.rpg?.badges?.["crate-cracker"] ?? latestCompletionAt;
  }
  rpg.retroHydrated = true;
  return rpg;
}

export function diffRpgReward(prevSave: SaveWithRpg, nextSave: SaveWithRpg, missionId?: string): RpgRewardSummary | null {
  const prev = prevSave.rpg;
  const next = nextSave.rpg;
  if (!next) return null;

  const base = prev ?? emptyRpgState(false);
  const xpGained = Math.max(0, next.xp - base.xp);
  const salvageGained = Math.max(0, next.salvage - base.salvage);
  const prevLvl = levelFromXp(base.xp).level;
  const newLvl = levelFromXp(next.xp).level;
  const leveledUp = newLvl > prevLvl;

  const prevCrateIds = new Set(base.crates.map((c) => c.id));
  const cratesDropped = next.crates.filter((c) => !prevCrateIds.has(c.id));
  const shieldCracked = next.shields < base.shields;
  const spreeReset = base.spree > 0 && next.spree === 0 && !shieldCracked;
  const cryoSavedStreak = next.inventory.cryoCells < base.inventory.cryoCells && next.streakDays > base.streakDays;
  const bossContained = next.bossesDefeated.length > base.bossesDefeated.length;
  const badgesUnlocked = Object.keys(next.badges).filter((b) => !base.badges[b]);

  const events: RpgEvent[] = [];
  if (bossContained) {
    events.push({ kind: "boss-contained", title: "Crisis Contained!", detail: "Open your Epic crate.", action: "crates" });
  }
  if (leveledUp) {
    events.push({
      kind: "level-up",
      title: `Level ${newLvl} Reached`,
      detail: rankForLevel(newLvl),
      action: "dossier",
    });
  }
  for (const tool of TOOLS) {
    if (badgesUnlocked.includes(tool.badge)) {
      events.push({ kind: "tool-unlocked", title: `${tool.name} unlocked`, detail: "Equip it in the locker.", action: "locker" });
    }
  }
  if (next.daily && next.daily !== base.daily) {
    const today = next.daily;
    const previous = base.daily?.date === today.date ? base.daily : null;
    const before = previous ? orderStatuses(previous) : [];
    const newlyReady = orderStatuses(today).filter((order) =>
      order.complete && !order.claimed && !before.some((old) => old.id === order.id && old.complete),
    ).length;
    if (newlyReady) events.push({
      kind: "orders-ready",
      title: newlyReady === 1 ? "Daily order complete" : `${newlyReady} daily orders complete`,
      detail: "Daily rewards are available until local midnight.",
      action: "depot",
    });
  }
  if (cratesDropped.length > 0 && !bossContained) {
    events.push({
      kind: "crate-dropped",
      title: "Supply Crate Earned",
      detail: cratesDropped.map((c) => `${c.tier.toUpperCase()} · ${c.source}`).join(", "),
      action: "crates",
    });
  }
  if (shieldCracked) {
    events.push({
      kind: "shield-cracked",
      title: "Surge Shield Cracked",
      detail: next.spree > 0 ? `Clean Spree (${next.spree}) preserved.` : "Absorbed failed deploy.",
      action: "supplies",
    });
  }
  if (spreeReset) {
    events.push({
      kind: "spree-broken",
      title: "Clean Spree Reset",
      detail: "Buy a Surge Shield to protect your next spree.",
      action: "supplies",
    });
  }
  if (cryoSavedStreak) {
    events.push({
      kind: "cryo-saved",
      title: "Cryo Cell Saved Streak",
      detail: `Streak held at ${next.streakDays} days.`,
      action: "dossier",
    });
  }
  for (const badgeId of badgesUnlocked) {
    const def = COMMENDATIONS.find((c) => c.id === badgeId);
    events.push({
      kind: "badge-unlocked",
      title: "Commendation Unlocked",
      detail: def?.name ?? badgeId,
      action: "dossier",
    });
  }

  if (missionId && xpGained > 0) {
    const completion = nextSave.completions[missionId]?.at(-1);
    const firstClear = !prevSave.completions[missionId]?.some((entry) => !entry.viaAssessment);
    const tool = earnedTool(base, !!completion?.maintenance, firstClear, next.spree > base.spree);
    if (completion && !completion.viaAssessment && tool) {
      events.push({ kind: "tool-bonus", title: tool.name, detail: `${toolPayout(tool)} included in this reward.` });
    }
  }

  return {
    xpGained,
    salvageGained,
    leveledUp,
    newLevel: newLvl,
    cratesDropped,
    shieldCracked,
    spreeReset,
    cryoSavedStreak,
    bossContained,
    badgesUnlocked,
    events,
  };
}

export function bossIntegrityPct(
  totalChecks: number,
  passedChecks: number,
  hasError: boolean,
  restored: boolean,
): number {
  if (restored) return 0;
  if (hasError || totalChecks <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(((totalChecks - passedChecks) / totalChecks) * 100)));
}

export function hasUnreadRpgRewards(
  rpg: RpgState | undefined,
  dueMaintenanceCount: number,
  nowIso?: string,
): boolean {
  if (!rpg) return false;
  if (rpg.crates.length > 0) return true;
  return dailyOrderStatuses(rpg, dueMaintenanceCount, nowIso).some((o) => o.complete && !o.claimed);
}

const VALID_CRATE_TIERS = new Set<CrateTier>(["common", "rare", "epic", "mythic"]);

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === "string");
}

function isFiniteNonNegInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0;
}

export function validateRpgState(value: unknown): RpgState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const r = value as Partial<RpgState>;

  if (typeof r.retroHydrated !== "boolean") return null;
  if (r.legacyCredit !== undefined) {
    const credit = r.legacyCredit;
    if (!credit || typeof credit.dismissed !== "boolean" ||
        ![credit.campaignXp, credit.maintenanceXp, credit.restorationXp, credit.salvage, credit.crates].every(isFiniteNonNegInt)) return null;
  }
  if (typeof r.callsign !== "string" || r.callsign.trim().length === 0 || r.callsign.length > 24) return null;
  if (!isAvatarId(r.avatarId)) return null;
  if (r.activeTitle !== null && r.activeTitle !== undefined && (typeof r.activeTitle !== "string" || !isCommendationId(r.activeTitle))) {
    return null;
  }

  for (const n of [
    r.xp,
    r.salvage,
    r.shields,
    r.maxShields,
    r.spree,
    r.bestSpree,
    r.overclockCharges,
    r.cratesOpened,
    r.streakDays,
    r.bestStreak,
  ]) {
    if (!isFiniteNonNegInt(n)) return null;
  }
  if ((r.shields as number) > (r.maxShields as number)) return null;

  if (!r.inventory || typeof r.inventory !== "object" || Array.isArray(r.inventory)) return null;
  if (!isFiniteNonNegInt(r.inventory.cryoCells) || !isFiniteNonNegInt(r.inventory.diagnosticScans)) return null;

  if (r.scanActiveFor !== null && r.scanActiveFor !== undefined && typeof r.scanActiveFor !== "string") return null;

  if (!Array.isArray(r.crates)) return null;
  for (const c of r.crates) {
    if (
      !c ||
      typeof c !== "object" ||
      Array.isArray(c) ||
      typeof c.id !== "string" ||
      !VALID_CRATE_TIERS.has(c.tier) ||
      typeof c.source !== "string" ||
      typeof c.earnedAt !== "string" ||
      !Number.isFinite(Date.parse(c.earnedAt))
    ) {
      return null;
    }
  }

  if (r.lastActiveDate !== null && r.lastActiveDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(r.lastActiveDate)) {
    return null;
  }

  if (r.weeklyGoal !== undefined && (!isFiniteNonNegInt(r.weeklyGoal) || r.weeklyGoal > 7)) return null;
  if (!r.activityDays || typeof r.activityDays !== "object" || Array.isArray(r.activityDays)) return null;
  for (const [k, v] of Object.entries(r.activityDays)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !isFiniteNonNegInt(v)) return null;
  }

  if (r.daily !== null && r.daily !== undefined) {
    const d = r.daily;
    if (
      typeof d !== "object" ||
      Array.isArray(d) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(d.date) ||
      !isFiniteNonNegInt(d.missionsCompleted) ||
      !isFiniteNonNegInt(d.cleanMissions) ||
      !isFiniteNonNegInt(d.maintenanceCompleted) ||
      typeof d.enduranceUsesMaintenance !== "boolean" ||
      !d.claimed ||
      typeof d.claimed !== "object" ||
      Array.isArray(d.claimed) ||
      typeof d.claimed.checkin !== "boolean" ||
      typeof d.claimed.clean !== "boolean" ||
      typeof d.claimed.endurance !== "boolean"
    ) {
      return null;
    }
  }

  if (!r.badges || typeof r.badges !== "object" || Array.isArray(r.badges)) return null;
  for (const [k, v] of Object.entries(r.badges)) {
    if (!isCommendationId(k) || typeof v !== "string" || !Number.isFinite(Date.parse(v))) return null;
  }

  for (const arr of [
    r.systemsBonusAwarded,
    r.regionsBonusAwarded,
    r.bossesDefeated,
    r.masteryUpgraded,
    r.scannedClears,
  ]) {
    if (!isStringArray(arr)) return null;
  }

  if (r.locker !== undefined && !validLocker(r.locker, r.badges)) return null;
  return r as RpgState;
}
