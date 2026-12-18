import { expect, test } from "vitest";
import { changeLocker, FINISHES, lockerOf, TOOLS } from "../src/game/locker";
import { applyCampaignSubmitRpg, applyReviewSubmitRpg, diffRpgReward, emptyRpgState, openSupplyCrate, type RpgState } from "../src/game/rpg";
import { emptySave, parseSave, reducer } from "../src/game/save";

const now = "2026-01-08T12:00:00Z";
const clear = { missionId: "wake-terminal", support: "standard", passed: true, alsoRestores: [], now } as const;
const veteran = (): RpgState => ({
  ...emptyRpgState(), retroHydrated: true, salvage: 600,
  badges: Object.fromEntries(TOOLS.map((tool) => [tool.badge, now])),
});

test("old saves unlock earned tools and new players receive the unlock notice on the first clear", () => {
  const base = { ...emptySave(), rpg: emptyRpgState() };
  const equip = { type: "equip-tool", tool: "collector" } as const;
  expect(reducer(base, equip)).toBe(base);
  const completed = reducer(base, { type: "submitted", ...clear, alsoRestores: [] });
  expect(diffRpgReward(base, completed)?.events).toContainEqual(expect.objectContaining({ kind: "tool-unlocked", action: "locker" }));
  expect(reducer(completed, equip).rpg?.locker?.tool).toBe("collector");
  const old = { ...emptySave(), rpg: veteran() };
  for (const tool of TOOLS) expect(reducer(old, { ...equip, tool: tool.id }).rpg?.locker?.tool).toBe(tool.id);
});

test("tools are exclusive, apply after overclock, and never farm rewards for identical replays", () => {
  const magnet = changeLocker(veteran(), { type: "equip-tool", tool: "collector" });
  const save = { ...emptySave(), rpg: magnet };
  const first = reducer(save, { type: "submitted", ...clear, alsoRestores: [] });
  expect(first.rpg?.salvage).toBe(624);
  expect(diffRpgReward(save, first, clear.missionId)?.events).toContainEqual({
    kind: "tool-bonus", title: "Salvage magnet", detail: "+4 salvage included in this reward.",
  });
  expect(reducer(first, { type: "submitted", ...clear, alsoRestores: [] }).rpg?.salvage).toBe(624);
  const coil = changeLocker({ ...magnet, overclockCharges: 1 }, { type: "equip-tool", tool: "coil" });
  const campaign = (rpg: RpgState, passed = true) => applyCampaignSubmitRpg({ ...save, rpg }, { ...clear, passed, alsoRestores: [] });
  expect(campaign(coil)).toMatchObject({ xp: 130, salvage: 620 });
  expect(campaign(coil, false)).toMatchObject({ xp: 0, salvage: 600 });
  expect(applyCampaignSubmitRpg({ ...save, rpg: coil }, { ...clear, support: "guided", alsoRestores: [] }).xp).toBe(80);
  const relay = changeLocker(coil, { type: "equip-tool", tool: "relay" });
  expect(campaign(relay).xp).toBe(120);
  const review = { skill: "loops", missionId: "review", round: 0, passed: true, now };
  expect(applyReviewSubmitRpg({ ...save, rpg: relay }, review).xp).toBe(190);
  expect(applyReviewSubmitRpg({ ...save, rpg: relay }, { ...review, passed: false }).xp).toBe(0);
  expect(changeLocker(relay, { type: "equip-tool", tool: null }).locker?.tool).toBeNull();
});

test("finishes charge once, reject overspending, and survive backups without losing ownership", () => {
  const buy = { type: "buy-finish", finish: "polar" } as const;
  const save = { ...emptySave(), rpg: veteran() };
  expect(reducer(save, { ...buy, type: "equip-finish" })).toBe(save);
  const bought = reducer(save, buy);
  expect(bought.rpg?.salvage).toBe(0);
  expect(reducer(bought, buy)).toBe(bought);
  expect(reducer(bought, { ...buy, finish: "ember" })).toBe(bought);
  const restored = parseSave(JSON.stringify(bought))!;
  expect(restored.rpg?.locker).toEqual({ tool: null, owned: ["ridge", "polar"], finish: "polar" });
  expect(reducer(restored, { type: "equip-finish", finish: "ridge" }).rpg?.salvage).toBe(0);
  const base = lockerOf(veteran());
  for (const bad of [{ owned: [] }, { owned: ["ridge","fake"] }, { owned: ["ridge","ridge"] }, { finish: "polar" }, { tool: "relay" }]) {
    expect(parseSave(JSON.stringify({ ...save, rpg: { ...emptyRpgState(), locker: { ...base, ...bad } } }))).toBeNull();
  }
});

test("Epic and Mythic crates fill the collection in order and convert duplicates to salvage", () => {
  let rpg = changeLocker(veteran(), { type: "buy-finish", finish: "ember" });
  for (const finish of ["glacier", "pine", "polar", null]) {
    rpg.crates = [{ id: "test", source: "test", tier: finish === "pine" ? "mythic" : "epic", earnedAt: now }];
    const opened = openSupplyCrate(rpg, "test", undefined, [0, 0.99])!;
    rpg = opened.nextRpg;
    expect(lockerOf(rpg).finish).toBe("ember");
    if (finish) expect(lockerOf(rpg).owned.at(-1)).toBe(finish);
    else expect(opened.loot.overflowSalvage).toBe(50);
    expect(openSupplyCrate(rpg, "test")).toBeNull();
  }
  expect(lockerOf(rpg).owned.length).toBe(FINISHES.length);
});
