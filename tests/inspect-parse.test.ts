import { expect, test } from "vitest";
import { parseMission } from "../src/content/parse";

function fixture(front: string, faults: string | null, starter = "") {
  const block = (language: string, body: string) => ["```" + language, body, "```"].join("\n");
  return [
    "---", "id: example", "title: Example", "system: Battery bank", "symbol: equipment",
    "scene: tests", "skills: functions", front, "---",
    "## Briefing", "## Objective", "## Concept", "## Hints", "1. Read.", "## Restored",
    starter ? "## Starter: " + starter : "## Starter", block("python", "a\nb\nc\nd\ne\nf"),
    "## Checks", block("python", "pass"), "## Solution", block("python", "pass"),
    ...(faults === null ? [] : ["## Faults", block("text", faults)]),
  ].join("\n");
}

test("an inspection mission parses its faults", () => {
  const m = parseMission(fixture("inspect: stated", "2: Subtracts the wrong way round.\n5-6: Resets the total."), "x.md");
  expect(m.kind).toBe("code");
  expect(m.inspection).toEqual({ stated: true, faults: [
    { from: 2, to: 2, note: "Subtracts the wrong way round." },
    { from: 5, to: 6, note: "Resets the total." },
  ]});
});
test("'none' means a fault-free change", () => {
  expect(parseMission(fixture("inspect: unstated", "none"), "x.md").inspection).toEqual({ stated: false, faults: [] });
});
test("ordinary code missions have no inspection", () => {
  expect(parseMission(fixture("", null), "x.md").inspection).toBeNull();
});
test.each([
  ["inspect: maybe", "2: n", /inspect must be stated or unstated/],
  ["inspect: stated", null, /missing "## faults" section/],
  ["inspect: stated", "2", /fault line "2" needs a note/],
  ["inspect: stated", "4-3: n", /fault range 4-3 runs backwards/],
  ["inspect: stated", "2-4: a\n3: b", /faults overlap/],
  ["inspect: stated", "0: n", /start at 1/],
  ["inspect: stated", "7: n", /past the end/],
  ["inspect: stated", "99: n", /fault line 99 is past the end of the starter/],
  ["inspect: stated", "none", /a fault-free change must be unstated/],
])("rejects %s / %s", (front, faults, message) => {
  expect(() => parseMission(fixture(front, faults), "x.md")).toThrow(message);
});
test("inspection missions use one shared starter", () => {
  expect(() => parseMission(fixture("inspect: stated", "2: n", "guided"), "x.md"))
    .toThrow(/inspection missions use a single "## Starter"/);
});
test("## Faults without inspect: is an error", () => {
  expect(() => parseMission(fixture("", "2: n"), "x.md")).toThrow(/"## faults" needs inspect:/);
});
