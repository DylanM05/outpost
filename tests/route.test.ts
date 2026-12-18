import { expect, test } from "vitest";
import { REGIONS } from "../src/content/regions";
import { JOB_READY_ROUTE, isOnRoute } from "../src/content/route";

test.todo("every route stop is a real region, in play order", () => {
  const order = JOB_READY_ROUTE.map((s) => REGIONS.findIndex((r) => r.id === s.region));
  expect(order.every((i) => i >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
});
test("the road covers every main Python region from Act I to Act IX and ends at the open field", () => {
  const main = REGIONS.slice(0, REGIONS.findIndex((r) => r.id === "act9") + 1)
    .filter((r) => r.track === "python" && !r.sideProject).map((r) => r.id);
  for (const id of main) expect(isOnRoute(id)).toBe(true);
  expect(JOB_READY_ROUTE.at(-1)!.region).toBe("act49");
  expect(isOnRoute("act41")).toBe(true);
  expect(isOnRoute("act44")).toBe(false);
  expect(isOnRoute("act10")).toBe(false);
});
test("every stop explains itself in one line", () => {
  for (const s of JOB_READY_ROUTE) expect(s.why.length).toBeGreaterThan(10);
});
