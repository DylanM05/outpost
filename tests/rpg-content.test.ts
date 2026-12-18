import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { AVATARS, avatarById, isAvatarId } from "../src/content/avatars";
import { BOSSES, bossForRegion } from "../src/content/bosses";
import { COMMENDATIONS, isCommendationId, titleForCommendation } from "../src/content/commendations";
import { REGIONS } from "../src/content/regions";

test("avatar catalog defines 6 painted-enamel engineer portraits", () => {
  expect(AVATARS).toHaveLength(6);
  expect(new Set(AVATARS.map((a) => a.id)).size).toBe(6);
  for (const avatar of AVATARS) {
    expect(isAvatarId(avatar.id)).toBe(true);
    expect(avatar.src).toBe(`/art/avatars/${avatar.id}.webp`);
    expect(avatarById(avatar.id).id).toBe(avatar.id);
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

test("boss catalog covers all regions with matching track emblems", () => {
  expect(Object.keys(BOSSES).length).toBe(REGIONS.length);
  for (const region of REGIONS) {
    const boss = bossForRegion(region.id);
    expect(boss.regionId).toBe(region.id);
    expect(boss.track).toBe(region.track);
    expect(boss.threatName.trim().length).toBeGreaterThan(3);
    expect(boss.title.trim().length).toBeGreaterThan(3);
    expect(boss.subtitle.trim().length).toBeGreaterThan(3);
    expect(existsSync("public" + boss.emblemSrc)).toBe(true);
    expect(boss.emblemSrc).toBe(`/art/bosses/${region.track}-crisis.webp`);
  }
  expect(bossForRegion("missing-region").regionId).toBe("act1");
});
