import { expect, test, vi } from "vitest";
import { missions } from "../src/content";
import { projectStartCode, withProjectStart } from "../src/relay/checks";
import { relay } from "../src/relay/session";
import { clearWorkspace, loadWorkspace, saveWorkspace } from "../src/relay/workspace";

// Its own file: the relay keeps the first machine it starts.
test("project checks get the brief and base recorded outside the VM, and erase forgets every project", async () => {
  const field = missions.filter(m => m.region === "act49" && m.kind === "terminal");
  const second = field[1];
  let start = { brief: "fieldlog", base: "abc" };
  const calls: string[] = [];
  // checkCode embeds the visible checks as a JSON string.
  const encoded = JSON.stringify(withProjectStart(second.checks, JSON.stringify(start))).slice(1, 120);
  const machine = {
    reset: vi.fn(), resize: vi.fn(), restartShell: vi.fn(), pause: vi.fn(), onOutput: vi.fn(), onPrompt: vi.fn(),
    call: vi.fn(async (code: string) => {
      calls.push(code);
      if (code === projectStartCode()) return start;
      if (code.includes("_save_workspace(")) return "home";
      return { error: null, events: [], checks: [{ passed: true }] };
    }),
    exec: vi.fn(async () => ({ ok: true })),
  };
  vi.doMock("../src/relay/machine", () => ({ RelayMachine: { start: async () => machine } }));
  vi.stubGlobal("fetch", async () => Response.json({ state: "relay.bin" }));
  try {
    await clearWorkspace(second.id);
    await relay.reset(second);
    expect(JSON.parse((await loadWorkspace("start:" + second.id))!)).toEqual({ brief: "fieldlog", base: "abc" });
    await relay.check(second, "submit", "");
    expect(calls.at(-2)).toContain(encoded);

    // A restored workspace keeps the start it began with, whatever the home folder says now.
    start = { brief: "own", base: "def" };
    await saveWorkspace(second.id, "draft");
    await relay.open(field[0]);
    await relay.open(second);
    await relay.check(second, "submit", "");
    expect(calls.at(-2)).toContain(encoded);
    expect(calls.filter(code => code === projectStartCode())).toHaveLength(1);

    await relay.eraseAll();
    for (const key of [second.id, "start:" + second.id, "checkpoint:" + field[0].id]) expect(await loadWorkspace(key)).toBeNull();
  } finally {
    vi.unstubAllGlobals();
    vi.doUnmock("../src/relay/machine");
  }
});

