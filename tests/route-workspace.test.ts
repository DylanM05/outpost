import { expect, test, vi } from "vitest";
import { missions } from "../src/content";
import { loadWorkspaceCode, setupCode } from "../src/relay/checks";
import { relay } from "../src/relay/session";
import { clearWorkspace, loadWorkspace, saveWorkspace } from "../src/relay/workspace";

test("a submitted project survives switching missions without IndexedDB", async () => {
  const id = "checkpoint:build-the-core";
  await saveWorkspace(id, "submitted");
  await saveWorkspace("build-the-core", "later edit");
  expect(await loadWorkspace(id)).toBe("submitted");
  await saveWorkspace(id, "resubmitted");
  expect(await loadWorkspace(id)).toBe("resubmitted");
  await clearWorkspace(id);
  await clearWorkspace("build-the-core");
  expect(await loadWorkspace(id)).toBeNull();
});

test("the relay inherits only passed submissions and recovers from a damaged checkpoint", async () => {
  const [first, second] = missions.filter(m => m.region === "act49");
  const key = "checkpoint:" + first.id;
  let home = "submitted";
  let passed = true;
  const machine = {
    reset: vi.fn(), resize: vi.fn(), restartShell: vi.fn(), pause: vi.fn(), onOutput: vi.fn(), onPrompt: vi.fn(),
    call: vi.fn(async (code: string) => code.includes("_save_workspace(") ? home :
      { error: null, events: [], checks: [{ passed }] }),
    exec: vi.fn(async (code: string) => ({ ok: code !== loadWorkspaceCode("damaged") })),
  };
  vi.doMock("../src/relay/machine", () => ({ RelayMachine: { start: async () => machine } }));
  vi.stubGlobal("fetch", async () => Response.json({ state: "relay.bin" }));
  try {
    await relay.check(first, "run", "");
    expect(await loadWorkspace(key)).toBeNull();
    await relay.check(first, "submit", "");
    expect(relay.status).toMatchObject({ kind: "ready", temporaryCheckpoint: true });
    home = "later edit";
    passed = false;
    await relay.check(first, "submit", "");
    expect(await loadWorkspace(first.id)).toBe("later edit");
    expect(await loadWorkspace(key)).toBe("submitted");
    await relay.open(second);
    expect(machine.exec).toHaveBeenCalledWith(loadWorkspaceCode("submitted"));

    await saveWorkspace(key, "damaged");
    await saveWorkspace(second.id, "draft");
    await relay.open(first);
    await relay.open(second);
    expect(machine.exec).toHaveBeenLastCalledWith(loadWorkspaceCode("draft"));
    machine.reset.mockClear();
    machine.call.mockClear();
    await relay.reset(second);
    expect(machine.exec).toHaveBeenLastCalledWith(loadWorkspaceCode("damaged"));
    expect(machine.reset).toHaveBeenCalledTimes(2);
    expect(machine.call).toHaveBeenCalledWith(setupCode(second.setup), false, 90_000);
    expect(relay.status).toEqual({ kind: "ready", missionId: second.id });
  } finally {
    vi.unstubAllGlobals();
    vi.doUnmock("../src/relay/machine");
  }
});

test("the release starts from the last checkpoint and never from a finished example", () => {
  const ship = missions.find(m => m.id === "ship-it")!;
  expect(ship.assessment).toBe(true);
  expect(ship.workspaceFrom).toBe("prove-it-with-tests");
  expect(ship.setup).not.toContain("add_entry");
  const tests = missions.find(m => m.id === "prove-it-with-tests")!;
  expect(tests.setup).toContain("add_entry");
});
