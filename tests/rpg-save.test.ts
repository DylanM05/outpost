import { expect, test } from "vitest";
import { emptyRpgState, localDateKey, type RpgSubmitContext } from "../src/game/rpg";
import { playRpgCue } from "../src/game/rpgAudio";
import { loadRpgPrefs, storeRpgPrefs } from "../src/game/rpgPrefs";
import { emptySave, parseSave, reducer, type SaveData } from "../src/game/save";

const DAY1 = "2026-04-10T15:00:00.000Z";

const CTX: RpgSubmitContext = {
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
};

test("parseSave accepts legacy v1 saves without rpg and validates/round-trips valid rpg saves", () => {
  const legacyJson = JSON.stringify(emptySave());
  const legacy = parseSave(legacyJson)!;
  expect(legacy).not.toBeNull();
  expect(legacy.rpg).toBeUndefined();

  const validRpg = emptyRpgState(true, DAY1);
  validRpg.xp = 140;
  validRpg.salvage = 55;
  const withRpg: SaveData = { ...emptySave(), rpg: validRpg };
  const parsed = parseSave(JSON.stringify(withRpg))!;
  expect(parsed).not.toBeNull();
  expect(parsed.rpg?.xp).toBe(140);
  expect(parsed.rpg?.crates).toHaveLength(1);

  for (const badPatch of [
    { xp: -5 },
    { salvage: -1 },
    { avatarId: "elf" },
    { crates: [{ id: "1", tier: "legendary", source: "x", earnedAt: DAY1 }] },
    { scannedClears: "bad" },
    { callsign: "" },
    { shields: 5 },
  ]) {
    const raw = JSON.stringify({ ...withRpg, rpg: { ...validRpg, ...badPatch } });
    expect(parseSave(raw)).toBeNull();
  }
});

test("reducer executes RPG actions, updates rpg on submitted/review-submitted, and clears scanActiveFor on replay", () => {
  let save = emptySave();
  const initialRpg = { ...emptyRpgState(true, DAY1), salvage: 100, shields: 2 };
  save = reducer(save, { type: "rpg-hydrate", rpg: initialRpg });
  expect(save.rpg?.crates).toHaveLength(1);

  save = reducer(save, {
    type: "rpg-set-identity",
    callsign: "   KESTREL-LEAD-ENGINEER-999999   ",
    avatarId: "cartographer",
    activeTitle: null,
  });
  expect(save.rpg?.callsign).toBe("KESTREL-LEAD-ENGINEER-99");
  expect(save.rpg?.callsign.length).toBe(24);
  expect(save.rpg?.avatarId).toBe("cartographer");

  save = reducer(save, { type: "rpg-buy-item", item: "scan" });
  expect(save.rpg?.inventory.diagnosticScans).toBe(1);
  expect(save.rpg?.salvage).toBe(65);

  save = reducer(save, { type: "rpg-activate-scan", missionId: "wake-terminal" });
  expect(save.rpg?.scanActiveFor).toBe("wake-terminal");
  expect(save.rpg?.inventory.diagnosticScans).toBe(0);

  // Replaying the scanned mission clears scanActiveFor cleanly
  save = reducer(save, { type: "replay", missionId: "wake-terminal" });
  expect(save.rpg?.scanActiveFor).toBeNull();

  // Opening crate deterministically awards salvage + shield (2 -> 3)
  save = reducer(save, { type: "rpg-open-crate", crateId: "welcome-crate", roll: [0, 0.99] });
  expect(save.rpg?.crates).toHaveLength(0);
  expect(save.rpg?.salvage).toBe(85);
  expect(save.rpg?.shields).toBe(3);

  // Campaign submit awards XP & updates daily order progress
  save = reducer(save, {
    type: "submitted",
    missionId: "wake-terminal",
    passed: true,
    support: "standard",
    alsoRestores: [],
    now: DAY1,
    rpgContext: CTX,
  });
  expect(save.rpg?.xp).toBe(60);
  expect(save.rpg?.daily?.date).toBe(localDateKey(DAY1));
  expect(save.rpg?.daily?.missionsCompleted).toBe(1);

  save = reducer(save, { type: "rpg-claim-order", orderId: "checkin", now: DAY1 });
  expect(save.rpg?.xp).toBe(100);
  expect(save.rpg?.daily?.claimed.checkin).toBe(true);

  // Maintenance submit updates rpg on active review
  save = reducer(save, {
    type: "review-start",
    skill: "output",
    missionId: "maint-output-1",
    state: { round: 0, step: 0, dueAt: DAY1, active: false, missionId: "maint-output-1" },
    now: DAY1,
  });
  save = reducer(save, {
    type: "review-submitted",
    skill: "output",
    missionId: "maint-output-1",
    round: 0,
    passed: true,
    now: DAY1,
    rpgContext: CTX,
  });
  expect(save.rpg?.xp).toBe(185);
});

test("review-submitted that earns Retained unlocks retention-steward immediately", () => {
  const EIGHT_DAYS_LATER = "2026-11-26T10:00:00.000Z";
  let save: SaveData = {
    ...emptySave(),
    rpg: {
      ...emptyRpgState(false, DAY1),
      retroHydrated: true,
    },
    reviews: {
      output: {
        round: 1,
        step: 1,
        dueAt: EIGHT_DAYS_LATER,
        active: false,
        missionId: "maint-output-1",
        independentAt: "2026-11-10T10:00:00.000Z",
      },
    },
  };
  save = reducer(save, {
    type: "review-start",
    skill: "output",
    missionId: "maint-output-1",
    state: save.reviews.output!,
    now: EIGHT_DAYS_LATER,
  });
  save = reducer(save, {
    type: "review-submitted",
    skill: "output",
    missionId: "maint-output-1",
    round: 1,
    passed: true,
    now: EIGHT_DAYS_LATER,
    rpgContext: CTX,
  });
  expect(save.reviews.output?.retainedAt).toBe(EIGHT_DAYS_LATER);
  expect(save.rpg?.badges["retention-steward"]).toBe(EIGHT_DAYS_LATER);
});

test("rpgPrefs and rpgAudio are safe in Node SSR without window or AudioContext", () => {
  expect(loadRpgPrefs()).toEqual({ quietHud: false, soundEnabled: true });
  expect(() => storeRpgPrefs({ quietHud: true, soundEnabled: false })).not.toThrow();
  expect(() => playRpgCue("levelUp", true)).not.toThrow();
  expect(() => playRpgCue("pass", false)).not.toThrow();
});

test("a project snapshot records submitted code and survives edits, failed replays and backup restore", () => {
  const missionId = "restart-outpost";
  const code = "def diagnose(log): return {}";
  const submit = {
    type: "submitted", missionId, passed: true, support: "challenge", alsoRestores: [],
    rpgContext: { ...CTX, isAssessment: true }, projectCode: code, now: DAY1,
  } satisfies Parameters<typeof reducer>[1];
  const played = reducer(reducer(emptySave(), { type: "edit", missionId, code: "new draft" }), submit);
  const replay = reducer(played, { type: "replay", missionId });
  const failed = reducer(replay, { ...submit, passed: false, projectCode: "incomplete" });
  expect(parseSave(JSON.stringify(failed))?.projectSubmissions?.[missionId]).toEqual({ code, at: DAY1 });
  expect(reducer(emptySave(), { ...submit, rpgContext: CTX }).projectSubmissions).toBeUndefined();
  expect(reducer(emptySave(), { ...submit, projectCode: undefined }).projectSubmissions).toBeUndefined();
  expect(parseSave(JSON.stringify({ ...played, projectSubmissions: { [missionId]: { code: 4, at: DAY1 } } }))).toBeNull();
});
