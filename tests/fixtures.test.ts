import { expect, test } from "vitest";
import { allMissions } from "../src/content";
import code from "../src/content/act1/01a-wake-terminal.md?raw";
import terminal from "../src/content/act3/01a-wake-the-relay.md?raw";
import { projectFiles, projectNames } from "../src/content/fixtures";
import { parseMission } from "../src/content/parse";

test("a fixture is bundled with its relative paths", () => {
  expect(projectNames()).toContain("demo");
  expect(Object.keys(projectFiles("demo")).sort()).toEqual(["README.md", "hello.py"]);
});

test("an unknown project is an error", () => {
  expect(() => projectFiles("nope")).toThrow("Unknown project: nope");
});

test("project: is read on terminal missions and refused elsewhere", () => {
  const withProject = (source: string) => source.replace("---\n", "---\nproject: demo\n");
  expect(parseMission(withProject(terminal), "terminal.md").project).toBe("demo");
  expect(parseMission(terminal, "terminal.md").project).toBe("");
  expect(() => parseMission(withProject(code), "code.md")).toThrow(/project/);
});

test("every mission's project exists", () => {
  for (const mission of allMissions.filter(m => m.project)) expect(projectNames()).toContain(mission.project);
});
