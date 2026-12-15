import { expect, test } from "vitest";
import { practiceWeek, streakStatus } from "../src/game/activity";
import { emptyRpgState } from "../src/game/rpg";
import { emptySave, parseSave, reducer } from "../src/game/save";

test("a weekly target counts distinct local days across a year boundary and omits future activity", () => {
  const rpg = { ...emptyRpgState(), weeklyGoal: 2, activityDays: {
    "2025-12-28": 6, "2025-12-29": 3, "2026-01-01": 1, "2026-01-04": 2,
  } };
  const week = practiceWeek(rpg, "2026-01-01");
  expect(week.days[0].key).toBe("2025-12-29");
  expect(week.days[6].key).toBe("2026-01-04");
  expect(week).toMatchObject({ active: 2, total: 4, achieved: true });
  expect(practiceWeek(rpg, "2026-01-05").active).toBe(0);
});

test("weekly goals survive backups and reject invalid counts without awarding XP", () => {
  const save = reducer(emptySave(), { type: "rpg-weekly-goal", days: 4 });
  expect(parseSave(JSON.stringify(save))?.rpg).toMatchObject({ weeklyGoal: 4, xp: 0 });
  for (const days of [-1, 1.5, 8]) {
    expect(reducer(save, { type: "rpg-weekly-goal", days })).toBe(save);
    expect(parseSave(JSON.stringify({ ...save, rpg: { ...save.rpg, weeklyGoal: days } }))).toBeNull();
  }
  expect(practiceWeek(emptyRpgState()).achieved).toBe(false);
});

test("a stale streak is only recoverable for a single missed day with a Cryo Cell", () => {
  const rpg = { ...emptyRpgState(), lastActiveDate: "2026-03-07", streakDays: 6 };
  rpg.inventory.cryoCells = 0;
  expect(streakStatus(rpg, "2026-03-08").days).toBe(6);
  expect(streakStatus(rpg, "2026-03-09").days).toBe(0);
  rpg.inventory.cryoCells = 1;
  expect(streakStatus(rpg, "2026-03-09").days).toBe(6);
  expect(streakStatus(rpg, "2026-03-10").days).toBe(0);
  expect(rpg.inventory.cryoCells).toBe(1);
});
