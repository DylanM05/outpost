import { expect, test } from "vitest";
import { missions, reviewMissions } from "../src/content";
import { emptySave, parseSave, reducer } from "../src/game/save";
import {
  activateDiagnosticScan,
  applyCampaignSubmitRpg,
  applyReviewSubmitRpg,
  bossIntegrityPct,
  buyDepotItem,
  calendarDaysBetween,
  claimDailyOrder,
  crateTierForSpree,
  dailyOrderStatuses,
  diffRpgReward,
  emptyRpgState,
  evaluateCommendations,
  hasUnreadRpgRewards,
  hydrateRpg,
  levelFromXp,
  localDateKey,
  openSupplyCrate,
  rankForLevel,
  validateRpgState,
  xpNeededForLevel,
  type RpgState,
  type RpgSubmitContext,
} from "../src/game/rpg";
import type { Completion, SaveData } from "../src/game/save";

function makeSave(overrides: Partial<SaveData & { rpg?: RpgState }> = {}): SaveData & { rpg?: RpgState } {
  return {
    version: 1,
    profile: { experience: "tutorials", background: [], support: "standard" },
    currentMission: "wake-terminal",
    drafts: {},
    hintsRevealed: {},
    submits: {},
    completions: {},
    reviews: {},
    missionSupport: {},
    solutionsViewed: {},
    confidenceLog: [],
    ...overrides,
  };
}

function makeCtx(overrides: Partial<RpgSubmitContext> = {}): RpgSubmitContext {
  return {
    missionKind: "code",
    region: "act1",
    system: "Terminal",
    isAssessment: false,
    completesSystem: false,
    completesRegion: false,
    dueMaintenanceCount: 0,
    completedTracksCount: 1,
    hasRetainedSkill: false,
    allCampaignRestored: false,
    ...overrides,
  };
}

const DAY1 = "2026-03-07T14:00:00.000Z";

test("xp curve and rank derivation follow spec formula across levels 1 to 100", () => {
  expect(xpNeededForLevel(1)).toBe(100);
  expect(xpNeededForLevel(2)).toBe(147);
  expect(levelFromXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpToNextLevel: 100 });
  expect(levelFromXp(99)).toEqual({ level: 1, xpIntoLevel: 99, xpToNextLevel: 100 });
  expect(levelFromXp(100)).toEqual({ level: 2, xpIntoLevel: 0, xpToNextLevel: 147 });
  expect(levelFromXp(247)).toEqual({ level: 3, xpIntoLevel: 0, xpToNextLevel: xpNeededForLevel(3) });

  expect(rankForLevel(1)).toBe("Field Apprentice");
  expect(rankForLevel(3)).toBe("Relay Technician");
  expect(rankForLevel(15)).toBe("Ridge Engineer");
  expect(rankForLevel(85)).toBe("Frontier Legend");
});

test("campaign payout awards anti-farming amounts, one-time mastery upgrade, system/act bonuses, and overclock 2x charges", () => {
  // Clean first pass on predict/terminal vs code
  const save0 = makeSave({ rpg: emptyRpgState(false, DAY1) });
  const r1 = applyCampaignSubmitRpg(save0, {
    missionId: "wake-terminal",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx({ missionKind: "code", completesSystem: false }),
  });
  expect(r1.xp).toBe(60);
  expect(r1.salvage).toBe(20);
  expect(r1.spree).toBe(1);

  // Subsequent replay of cleanly solved mission grants 0 XP / 0 salvage / unchanged spree
  const saveCleanDone = makeSave({
    completions: {
      "wake-terminal": [{ support: "standard", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false }],
    },
    rpg: r1,
  });
  const rReplay = applyCampaignSubmitRpg(saveCleanDone, {
    missionId: "wake-terminal",
    passed: true,
    support: "challenge",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rReplay.xp).toBe(60);
  expect(rReplay.salvage).toBe(20);
  expect(rReplay.spree).toBe(1);

  // Assisted first pass (guided) grants 40 / 14 without advancing spree
  const rAssisted = applyCampaignSubmitRpg(save0, {
    missionId: "read-gauges",
    passed: true,
    support: "guided",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx({ missionKind: "predict", completesSystem: true, completesRegion: true }),
  });
  expect(rAssisted.xp).toBe(40 + 40 + 150);
  expect(rAssisted.salvage).toBe(14 + 15 + 50);
  expect(rAssisted.spree).toBe(0);
  expect(rAssisted.crates).toHaveLength(1);
  expect(rAssisted.crates[0].tier).toBe("rare");

  // One-time mastery upgrade when replaying an assisted mission cleanly, plus Overclock 2x charge test
  const assistedSave = makeSave({
    completions: {
      "wake-terminal": [{ support: "guided", hintsUsed: 1, submits: 2, at: DAY1, viaAssessment: false }],
    },
    rpg: { ...emptyRpgState(false, DAY1), overclockCharges: 2 },
  });
  const rUpgrade = applyCampaignSubmitRpg(assistedSave, {
    missionId: "wake-terminal",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rUpgrade.xp).toBe(50); // 25 * 2
  expect(rUpgrade.salvage).toBe(10);
  expect(rUpgrade.spree).toBe(1);
  expect(rUpgrade.overclockCharges).toBe(1);
  expect(rUpgrade.masteryUpgraded).toContain("wake-terminal");

  // Second clean replay after mastery upgrade pays 0 and does not burn Overclock charge
  const upgradedSave = makeSave({
    completions: {
      "wake-terminal": [
        { support: "guided", hintsUsed: 1, submits: 2, at: DAY1, viaAssessment: false },
        { support: "standard", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false },
      ],
    },
    rpg: rUpgrade,
  });
  const rSecond = applyCampaignSubmitRpg(upgradedSave, {
    missionId: "wake-terminal",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rSecond.xp).toBe(50);
  expect(rSecond.overclockCharges).toBe(1);
});

test("boss clear replaces base mission payout, suppresses skipped system/act bonuses, counts as 1 heatmap/order clear, and pays remainder on later genuine solve", () => {
  const baseRpg = emptyRpgState(false, DAY1);
  const save = makeSave({ rpg: baseRpg });
  const rBoss = applyCampaignSubmitRpg(save, {
    missionId: "restore-outpost",
    passed: true,
    support: "challenge",
    alsoRestores: ["m1", "m2"],
    now: DAY1,
    context: makeCtx({
      isAssessment: true,
      completesSystem: true,
      completesRegion: true,
    }),
  });

  // 250 boss + 2*15 skipped = 280 XP (NO +60 base, NO +40/+150 skipped windfalls)
  expect(rBoss.xp).toBe(280);
  // 80 boss + 2*5 skipped = 90 salvage
  expect(rBoss.salvage).toBe(90);
  // +1 spree max (not +2)
  expect(rBoss.spree).toBe(1);
  expect(rBoss.crates).toHaveLength(1);
  expect(rBoss.crates[0].tier).toBe("epic");
  expect(rBoss.bossesDefeated).toContain("restore-outpost");
  expect(rBoss.badges["boss-slayer"]).toBe(DAY1);
  expect(rBoss.badges["system-online"]).toBe(DAY1);
  expect(rBoss.badges["act-restored"]).toBe(DAY1);
  // Activity & Daily orders count 1 (the boss clear), not 1 + 2
  const dateKey = localDateKey(DAY1);
  expect(rBoss.activityDays[dateKey]).toBe(1);
  expect(rBoss.daily?.missionsCompleted).toBe(1);
  expect(rBoss.daily?.cleanMissions).toBe(1);

  // Later genuine clean solve of skipped "m1" pays uncollected remainder (+45 XP / +15 ◆ / +1 spree)
  const afterBossSave = makeSave({
    completions: {
      m1: [{ support: "challenge", hintsUsed: 0, submits: 0, at: DAY1, viaAssessment: true }],
      m2: [{ support: "challenge", hintsUsed: 0, submits: 0, at: DAY1, viaAssessment: true }],
      "restore-outpost": [{ support: "challenge", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false }],
    },
    rpg: rBoss,
  });
  const rGenuineM1 = applyCampaignSubmitRpg(afterBossSave, {
    missionId: "m1",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx({ completesSystem: false, completesRegion: false }),
  });
  expect(rGenuineM1.xp - rBoss.xp).toBe(45);
  expect(rGenuineM1.salvage - rBoss.salvage).toBe(15);
  expect(rGenuineM1.spree).toBe(2);
});

test("failed submit never cracks shields on guided or restored missions, absorbs hit at standard, resets spree at 0 shields, and handles maintenance submit #1", () => {
  const rpgStart: RpgState = { ...emptyRpgState(false, DAY1), shields: 2, spree: 4, bestSpree: 4 };

  // Guided failure does not crack shield or reset spree
  const rGuided = applyCampaignSubmitRpg(makeSave({ rpg: rpgStart }), {
    missionId: "wake-terminal",
    passed: false,
    support: "guided",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rGuided.shields).toBe(2);
  expect(rGuided.spree).toBe(4);

  // Already restored mission failure does not crack shield or reset spree
  const restoredSave = makeSave({
    completions: {
      "wake-terminal": [{ support: "standard", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false }],
    },
    rpg: rpgStart,
  });
  const rRestoredFail = applyCampaignSubmitRpg(restoredSave, {
    missionId: "wake-terminal",
    passed: false,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rRestoredFail.shields).toBe(2);
  expect(rRestoredFail.spree).toBe(4);

  // Standard failure cracks 1 shield and preserves spree
  const rCrack = applyCampaignSubmitRpg(makeSave({ rpg: rpgStart }), {
    missionId: "wake-terminal",
    passed: false,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rCrack.shields).toBe(1);
  expect(rCrack.spree).toBe(4);

  // Maintenance Submit #1 failure cracks remaining shield; Submit #2 pass still gets clean maintenance (85/30/+1 spree)
  const maintFail1 = applyReviewSubmitRpg(makeSave({ rpg: rCrack, submits: {} }), {
    skill: "functions",
    missionId: "maint-1",
    round: 0,
    passed: false,
    now: DAY1,
    context: makeCtx({ dueMaintenanceCount: 1 }),
  });
  expect(maintFail1.shields).toBe(0);
  expect(maintFail1.spree).toBe(4);

  const maintPass2 = applyReviewSubmitRpg(makeSave({ rpg: maintFail1, submits: { "maint-1": 1 } }), {
    skill: "functions",
    missionId: "maint-1",
    round: 0,
    passed: true,
    now: DAY1,
    context: makeCtx({ dueMaintenanceCount: 1 }),
  });
  expect(maintPass2.xp).toBe(85);
  expect(maintPass2.salvage).toBe(30);
  expect(maintPass2.spree).toBe(5);
  expect(maintPass2.crates).toHaveLength(1);
  expect(maintPass2.crates[0].tier).toBe("common");

  // Failing at 0 shields resets spree to 0
  const rBreak = applyCampaignSubmitRpg(makeSave({ rpg: { ...maintPass2, shields: 0 } }), {
    missionId: "other-mission",
    passed: false,
    support: "challenge",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(rBreak.shields).toBe(0);
  expect(rBreak.spree).toBe(0);
  expect(rBreak.bestSpree).toBe(5);
});

test("diagnostic scan protects XP/spree without double-dipping mastery upgrade and does not leak to other missions", () => {
  const armed = activateDiagnosticScan({ ...emptyRpgState(false, DAY1), inventory: { cryoCells: 0, diagnosticScans: 1 } }, "m-a")!;
  expect(armed.scanActiveFor).toBe("m-a");
  expect(armed.inventory.diagnosticScans).toBe(0);

  // Does not protect m-b when hintsUsed > 0
  const mBFailClean = applyCampaignSubmitRpg(makeSave({ hintsRevealed: { "m-b": 2 }, rpg: armed }), {
    missionId: "m-b",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx(),
  });
  expect(mBFailClean.xp).toBe(40);
  expect(mBFailClean.spree).toBe(0);
  expect(mBFailClean.scanActiveFor).toBe("m-a");

  // Protects m-a even with hints + solutionViewed, clears scanActiveFor, records scannedClears
  const mAPass = applyCampaignSubmitRpg(
    makeSave({ hintsRevealed: { "m-a": 2 }, solutionsViewed: { "m-a": true }, rpg: armed }),
    {
      missionId: "m-a",
      passed: true,
      support: "standard",
      alsoRestores: [],
      solutionViewed: true,
      now: DAY1,
      context: makeCtx(),
    },
  );
  expect(mAPass.xp).toBe(60);
  expect(mAPass.salvage).toBe(20);
  expect(mAPass.spree).toBe(1);
  expect(mAPass.scanActiveFor).toBeNull();
  expect(mAPass.scannedClears).toContain("m-a");

  // Replaying m-a later with 0 hints pays 0 XP (no double clean payout)
  const replayAfterScan = applyCampaignSubmitRpg(
    makeSave({
      completions: { "m-a": [{ support: "standard", hintsUsed: 2, submits: 1, at: DAY1, viaAssessment: false, solutionViewed: true }] },
      rpg: mAPass,
    }),
    {
      missionId: "m-a",
      passed: true,
      support: "standard",
      alsoRestores: [],
      now: DAY1,
      context: makeCtx(),
    },
  );
  expect(replayAfterScan.xp).toBe(60);
  expect(replayAfterScan.spree).toBe(1);
});

test("calendarDaysBetween handles DST 23h/25h days and Cryo Cell auto-saves a 1-day gap while resetting 2+ day gaps", () => {
  expect(calendarDaysBetween("2026-03-07", "2026-03-08")).toBe(1);
  expect(calendarDaysBetween("2026-11-01", "2026-11-02")).toBe(1);
  expect(calendarDaysBetween("2026-03-07", "2026-03-09")).toBe(2);

  const day1 = "2026-03-07T18:00:00.000Z";
  const day3 = "2026-03-09T18:00:00.000Z"; // missed 1 calendar day (Mar 8)
  const day6 = "2026-03-12T18:00:00.000Z"; // missed 2 calendar days

  const s1 = applyCampaignSubmitRpg(makeSave({ rpg: { ...emptyRpgState(false, day1), inventory: { cryoCells: 1, diagnosticScans: 0 } } }), {
    missionId: "m1",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: day1,
    context: makeCtx(),
  });
  expect(s1.streakDays).toBe(1);

  const s2 = applyCampaignSubmitRpg(makeSave({ rpg: s1 }), {
    missionId: "m2",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: day3,
    context: makeCtx(),
  });
  expect(s2.streakDays).toBe(2);
  expect(s2.inventory.cryoCells).toBe(0);

  const s3 = applyCampaignSubmitRpg(makeSave({ rpg: s2 }), {
    missionId: "m3",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: day6,
    context: makeCtx(),
  });
  expect(s3.streakDays).toBe(1);
  expect(s3.bestStreak).toBe(2);
});

test("spree crate drops, openSupplyCrate overflow conversion, depot caps, daily orders, and hydrateRpg work cleanly", () => {
  expect(crateTierForSpree(4)).toBeNull();
  expect(crateTierForSpree(5)).toBe("common");
  expect(crateTierForSpree(10)).toBe("rare");
  expect(crateTierForSpree(15)).toBe("rare");
  expect(crateTierForSpree(20)).toBe("epic");
  expect(crateTierForSpree(25)).toBe("mythic");
  expect(crateTierForSpree(30)).toBe("common");

  // Open common crate at full shields (3/3) -> overflow shield converts to +20 salvage
  const fullShieldRpg: RpgState = {
    ...emptyRpgState(true, DAY1),
    shields: 3,
    salvage: 10,
  };
  const opened = openSupplyCrate(fullShieldRpg, fullShieldRpg.crates[0].id, undefined, [0, 0.99])!;
  expect(opened.loot.salvage).toBe(20);
  expect(opened.loot.overflowSalvage).toBe(20);
  expect(opened.nextRpg.salvage).toBe(50); // 10 + 20 + 20
  expect(opened.nextRpg.crates).toHaveLength(0);
  expect(opened.nextRpg.cratesOpened).toBe(1);

  // Depot caps
  const richRpg: RpgState = { ...emptyRpgState(false, DAY1), salvage: 500, shields: 3, inventory: { cryoCells: 5, diagnosticScans: 5 } };
  expect(buyDepotItem(richRpg, "shield")).toBeNull();
  expect(buyDepotItem(richRpg, "cryo")).toBeNull();
  expect(buyDepotItem(richRpg, "scan")).toBeNull();
  const withOc = buyDepotItem(richRpg, "overclock")!;
  expect(withOc.salvage).toBe(440);
  expect(withOc.overclockCharges).toBe(5);

  // Daily orders & claiming
  let ordRpg = applyCampaignSubmitRpg(makeSave({ rpg: emptyRpgState(false, DAY1) }), {
    missionId: "m1",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx({ dueMaintenanceCount: 0 }),
  });
  ordRpg = applyCampaignSubmitRpg(makeSave({ rpg: ordRpg }), {
    missionId: "m2",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    context: makeCtx({ dueMaintenanceCount: 0 }),
  });
  const statuses = dailyOrderStatuses(ordRpg, 0, DAY1);
  expect(statuses.find((s) => s.id === "checkin")?.complete).toBe(true);
  expect(statuses.find((s) => s.id === "clean")?.complete).toBe(true);
  expect(statuses.find((s) => s.id === "endurance")?.complete).toBe(false);
  expect(hasUnreadRpgRewards(ordRpg, 0, DAY1)).toBe(true);

  const claimed = claimDailyOrder(ordRpg, "clean", DAY1, 0)!;
  expect(claimed.xp - ordRpg.xp).toBe(60);
  expect(claimed.salvage - ordRpg.salvage).toBe(30);
  expect(claimDailyOrder(claimed, "clean", DAY1, 0)).toBeNull();

  // Retroactive hydration on returning save: capped milestone crates (<= 3), historical streak, spree === 0
  const act1Missions = missions.filter((m) => m.region === "act1");
  const compMap: Record<string, Completion[]> = {};
  act1Missions.forEach((m, idx) => {
    const day = new Date(Date.UTC(2026, 2, 1 + (idx % 8), 12)).toISOString();
    compMap[m.id] = [{ support: "standard", hintsUsed: 0, submits: 1, at: day, viaAssessment: false }];
  });
  const hydrated = hydrateRpg(makeSave({ completions: compMap }), missions, reviewMissions, DAY1);
  expect(hydrated.retroHydrated).toBe(true);
  expect(hydrated.xp).toBeGreaterThan(2000);
  expect(hydrated.spree).toBe(0);
  expect(hydrated.bestSpree).toBe(0);
  expect(hydrated.bestStreak).toBe(8);
  expect(hydrated.crates.length).toBeLessThanOrEqual(3);
  expect(hydrated.crates.map((c) => c.tier)).toEqual(["rare", "epic", "mythic"]);
  expect(hydrated.badges["act-restored"]).toBeTruthy();
  expect(hydrated.badges["boss-slayer"]).toBeTruthy();
  expect(hydrated.badges["streak-7"]).toBeTruthy();
});

test("diffRpgReward, evaluateCommendations, bossIntegrityPct, and validateRpgState behave accurately", () => {
  const prev = makeSave({ rpg: { ...emptyRpgState(false, DAY1), xp: 70, salvage: 10, shields: 1, spree: 2 } });
  const next = makeSave({
    rpg: {
      ...prev.rpg!,
      xp: 130,
      salvage: 30,
      spree: 3,
      crates: [{ id: "c1", tier: "common", source: "test", earnedAt: DAY1 }],
      badges: { "first-light": DAY1 },
    },
  });
  const diff = diffRpgReward(prev, next)!;
  expect(diff.xpGained).toBe(60);
  expect(diff.salvageGained).toBe(20);
  expect(diff.leveledUp).toBe(true);
  expect(diff.newLevel).toBe(2);
  expect(diff.cratesDropped).toHaveLength(1);
  expect(diff.badgesUnlocked).toEqual(["first-light"]);

  expect(bossIntegrityPct(4, 3, false, false)).toBe(25);
  expect(bossIntegrityPct(4, 4, false, true)).toBe(0);
  expect(bossIntegrityPct(0, 0, false, false)).toBe(100);
  expect(bossIntegrityPct(4, 2, true, false)).toBe(100);

  expect(validateRpgState(next.rpg)?.xp).toBe(130);
  expect(validateRpgState({ ...next.rpg, xp: -1 })).toBeNull();
  expect(validateRpgState({ ...next.rpg, avatarId: "mage" })).toBeNull();
  expect(validateRpgState({ ...next.rpg, scannedClears: "bad" })).toBeNull();

  const badges = evaluateCommendations({ ...next.rpg!, cratesOpened: 5 }, { completedMissions: 4, completedTracksCount: 4, hasRetainedSkill: true }, DAY1);
  expect(badges["polyglot"]).toBe(DAY1);
  expect(badges["retention-steward"]).toBe(DAY1);
  expect(badges["crate-cracker"]).toBe(DAY1);
});

test("Field Endurance stays claimable if maintenance becomes due later in the day", () => {
  const rpg = {
    ...emptyRpgState(false, DAY1),
    daily: {
      date: localDateKey(DAY1),
      missionsCompleted: 3,
      cleanMissions: 0,
      maintenanceCompleted: 0,
      enduranceUsesMaintenance: false,
      claimed: { checkin: false, clean: false, endurance: false },
    },
  };
  const statuses = dailyOrderStatuses(rpg, 2, DAY1);
  const endurance = statuses.find((o) => o.id === "endurance")!;
  expect(endurance.complete).toBe(true);
  expect(endurance.progress).toBe(3);
  expect(endurance.target).toBe(3);
});

test("hydrateRpg resets derived totals if save.rpg exists with retroHydrated false", () => {
  const save: SaveData = {
    ...emptySave(),
    completions: {
      [missions[0].id]: [{ at: DAY1, hintsUsed: 0, submits: 1, support: "challenge", viaAssessment: false }],
    },
    rpg: {
      ...emptyRpgState(false, DAY1),
      callsign: "RE-HYDRATE",
      xp: 999,
      salvage: 500,
    },
  };
  const cleanHydrated = hydrateRpg({ ...save, rpg: undefined }, missions, reviewMissions, DAY1);
  const partialHydrated = hydrateRpg(save, missions, reviewMissions, DAY1);
  expect(partialHydrated.xp).toBe(cleanHydrated.xp);
  expect(partialHydrated.salvage).toBe(cleanHydrated.salvage);
  expect(partialHydrated.callsign).toBe("RE-HYDRATE");
  expect(partialHydrated.retroHydrated).toBe(true);
});

test("daily order XP awards the level 10 title immediately", () => {
  const rpg = emptyRpgState();
  for (let level = 1; level < 10; level++) rpg.xp += xpNeededForLevel(level);
  rpg.xp -= 40;
  rpg.daily = {
    date: localDateKey(DAY1), missionsCompleted: 1, cleanMissions: 0,
    maintenanceCompleted: 0, enduranceUsesMaintenance: false,
    claimed: { checkin: false, clean: false, endurance: false },
  };
  expect(claimDailyOrder(rpg, "checkin", DAY1)?.badges["level-10"]).toBe(DAY1);
  expect(rpg.badges["level-10"]).toBeUndefined();
});

test("legacy review history follows the language of its prerequisite", () => {
  const review = reviewMissions.find((m) => m.reviewSkill === "js-async")!;
  const completion: Completion = { support: "challenge", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false };
  const save = makeSave({ completions: {
    [review.prerequisite!]: [completion],
    [review.id]: [{ ...completion, maintenance: true }],
  } });
  const rpg = hydrateRpg(save, missions, reviewMissions, DAY1);
  expect(rpg.badges["multi-track"]).toBeUndefined();
});

test("legacy boss skips keep the live payout even after skipped repairs are replayed", () => {
  const act = missions.filter((m) => m.region === "act1");
  const boss = act.find((m) => m.assessment)!;
  const completion: Completion = { support: "challenge", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false };
  const skipped = act.filter((m) => m !== boss);
  const save = makeSave({ completions: Object.fromEntries(act.map((m) => [
    m.id, [{ ...completion, viaAssessment: m !== boss }],
  ])) });
  const live = applyCampaignSubmitRpg(emptySave(), {
    missionId: boss.id, passed: true, support: "challenge", alsoRestores: skipped.map((m) => m.id),
    now: DAY1, context: {
      missionKind: "code", region: boss.region, system: boss.system,
      isAssessment: true, completesRegion: true, completesSystem: true,
      dueMaintenanceCount: 0, completedTracksCount: 1, hasRetainedSkill: false, allCampaignRestored: false,
    },
  });
  expect(hydrateRpg(save, missions, reviewMissions, DAY1)).toMatchObject({ xp: live.xp, salvage: live.salvage });
  for (const m of skipped) save.completions[m.id].push({ ...completion, at: "2026-03-08T14:00:00Z" });
  expect(hydrateRpg(save, missions, reviewMissions, DAY1).xp).toBe(live.xp + skipped.length * 45);
});

test("legacy credit is a one-time receipt that survives spending, dismissal and restore", () => {
  const clear: Completion = { support: "standard", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false };
  const original = makeSave({ completions: {
    "wake-terminal": [clear, clear],
    "read-before-you-run": [clear],
    [reviewMissions[0].id]: [{ ...clear, maintenance: true }],
  } });
  const rpg = hydrateRpg(original, missions, reviewMissions, DAY1);
  expect(rpg.legacyCredit).toEqual({
    campaignXp: 115, maintenanceXp: 85, restorationXp: 40, salvage: 83, crates: 1, dismissed: false,
  });
  expect(rpg.xp).toBe(240);
  expect(rpg.salvage).toBe(83);
  const spent = reducer({ ...original, rpg }, { type: "rpg-open-crate", crateId: "welcome-crate", roll: [0, 0] });
  const dismissed = reducer(spent, { type: "dismiss-legacy-credit" });
  const restored = parseSave(JSON.stringify(dismissed))!;
  expect(restored.rpg?.crates).toEqual([]);
  expect(restored.rpg?.legacyCredit).toEqual({ ...rpg.legacyCredit, dismissed: true });
  expect(hydrateRpg(restored, missions, reviewMissions)).toEqual(restored.rpg);
  expect(reducer(restored, { type: "rpg-hydrate", rpg })).toBe(restored);
  expect(validateRpgState({ ...rpg, legacyCredit: { ...rpg.legacyCredit, campaignXp: -1 } })).toBeNull();
});

test("new players and empty or obsolete records do not trigger returning rewards", () => {
  const empty = makeSave({ completions: { "wake-terminal": [], obsolete: [
    { support: "guided", hintsUsed: 0, submits: 1, at: DAY1, viaAssessment: false },
  ] } });
  for (const save of [empty, emptySave()]) {
    const rpg = hydrateRpg(save, missions, reviewMissions, DAY1);
    expect(rpg.legacyCredit).toBeUndefined();
    expect(rpg.xp).toBe(0);
    expect(rpg.crates.map((crate) => crate.id)).toEqual(["welcome-crate"]);
  }
});

test("shipping before the optional review restores it with no XP, and playing it later still pays", () => {
  const now = "2026-12-20T10:00:00.000Z";
  const ship = (unrewarded?: string[]) => applyCampaignSubmitRpg(makeSave({ rpg: emptyRpgState(false, now) }), {
    missionId: "ship-it", passed: true, support: "challenge", alsoRestores: ["review-a-teammates-change"], unrewarded, now,
    context: makeCtx({ region: "act49", system: "Project release", isAssessment: true }),
  });
  const withoutReview = applyCampaignSubmitRpg(makeSave({ rpg: emptyRpgState(false, now) }), {
    missionId: "ship-it", passed: true, support: "challenge", alsoRestores: [], now,
    context: makeCtx({ region: "act49", system: "Project release", isAssessment: true }),
  });
  expect(ship(["review-a-teammates-change"]).xp).toBe(withoutReview.xp);
  expect(ship().xp).toBeGreaterThan(withoutReview.xp);

  const later = applyCampaignSubmitRpg(makeSave({
    completions: { "review-a-teammates-change": [{ support: "challenge", hintsUsed: 0, submits: 0, at: now, viaAssessment: true }] },
    rpg: ship(["review-a-teammates-change"]),
  }), {
    missionId: "review-a-teammates-change", passed: true, support: "challenge", alsoRestores: [], now,
    context: makeCtx({ region: "act49", system: "Project review" }),
  });
  expect(later.xp).toBeGreaterThan(ship(["review-a-teammates-change"]).xp);
});
