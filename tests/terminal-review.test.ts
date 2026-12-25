import { expect, test, vi } from "vitest";
import { missions, reviewMissions, regionOf } from "../src/content";
import { isOnRoute } from "../src/content/route";
import { DAY, maintenanceCalls } from "../src/game/maintenance";
import { campaignContinuation } from "../src/game/rules";
import { emptySave, parseSave, reducer } from "../src/game/save";
import { loadWorkspaceCode, setupCode } from "../src/relay/checks";
import { relay } from "../src/relay/session";
import { clearWorkspace, loadWorkspace } from "../src/relay/workspace";

const terminal = reviewMissions.filter(m => m.kind === "terminal");
const start = Date.parse("2026-01-01T00:00:00Z");
const at = (days: number) => new Date(start + days * DAY).toISOString();

test("terminal reviews rotate independently of campaign progress and return to the main road", () => {
  const skills = ["streams", "permissions", "git-history", "branches", "testing",
    "modules", "reading-files", "programs", "remotes", "commits", "undoing"] as const;
  expect(terminal).toHaveLength(skills.length * 3);
  const road = missions.filter(m => isOnRoute(m.region));
  const next = road.findIndex(m => m.region === "act50");
  const save = emptySave();
  for (const mission of road.slice(0, next)) {
    save.completions[mission.id] = [{ support: "guided", at: at(0), hintsUsed: 0, viaAssessment: false, submits: 1 }];
  }
  const calls = maintenanceCalls(missions, terminal, save);
  for (const skill of skills) {
    const variants = terminal.filter(m => m.reviewSkill === skill);
    expect(variants).toHaveLength(3);
    const { state, mission } = calls.find(c => c.skill === skill)!;
    expect(isOnRoute(regionOf(mission))).toBe(true);
    expect(state.dueAt).toBe(at(1));
    const opened = reducer(save, { type: "review-start", skill, missionId: mission.id, state, now: at(8) });
    const resumed = parseSave(JSON.stringify(opened))!;
    expect(resumed.reviews[skill]?.active).toBe(true);
    const passed = reducer(resumed, { type: "review-submitted", skill, missionId: mission.id, round: 0, passed: true, now: at(8) });
    expect(passed.reviews[skill]?.retainedAt).toBe(at(8));
    expect(maintenanceCalls(missions, variants, passed)[0].mission).toBe(variants[1]);
    expect(campaignContinuation(missions, passed, mission)).toBe(road[next]);
  }
});

test("the terminal resumes unfinished files but never reuses a solved workspace on a new round", async () => {
  const [task, other] = terminal;
  const machine = {
    reset: vi.fn(), resize: vi.fn(), restartShell: vi.fn(), pause: vi.fn(), onOutput: vi.fn(), onPrompt: vi.fn(),
    call: vi.fn(async (code: string) => code.includes("_save_workspace(") ? "in-progress" :
      { error: null, events: [], checks: [{ passed: false }] }),
    exec: vi.fn(async () => ({ ok: true })),
  };
  vi.doMock("../src/relay/machine", () => ({ RelayMachine: { start: async () => machine } }));
  vi.stubGlobal("fetch", async () => Response.json({ state: "relay.bin" }));
  try {
    await relay.check(task, "run", "", 0);
    expect(await loadWorkspace(task.id, 0)).toBe("in-progress");
    expect(await loadWorkspace(task.id, 3)).toBeNull();
    await relay.open(other, 1);
    await relay.open(task, 0);
    expect(machine.exec).toHaveBeenCalledWith(loadWorkspaceCode("in-progress"));
    machine.exec.mockClear();
    machine.call.mockClear();
    await relay.open(task, 3);
    expect(relay.status).toMatchObject({ kind: "ready", missionId: task.id, reviewRound: 3 });
    expect(machine.call).toHaveBeenCalledWith(setupCode(task.setup), false, 90_000);
    expect(machine.exec).not.toHaveBeenCalledWith(loadWorkspaceCode("in-progress"));
    await relay.check(task, "run", "", 3);
    expect(await loadWorkspace(task.id, 0)).toBeNull();
    expect(await loadWorkspace(task.id, 3)).toBe("in-progress");
  } finally {
    await clearWorkspace(task.id);
    vi.unstubAllGlobals();
    vi.doUnmock("../src/relay/machine");
  }
});
