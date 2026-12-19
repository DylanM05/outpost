import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { Game } from "../src/components/Game";
import { Bench, type BenchProps } from "../src/components/Bench";
import { InspectPanel } from "../src/components/InspectPanel";
import { missions } from "../src/content";
import { emptySave, reducer, type Action } from "../src/game/save";
import { LEAVE_CORRECT_LABEL } from "../src/game/inspect";
import type { RunResult } from "../src/python/harness";

let bench: BenchProps;
const run = vi.fn();
vi.mock("../src/components/Bench", async importOriginal => {
  const original = await importOriginal<typeof import("../src/components/Bench")>();
  return { ...original, Bench: (props: BenchProps) => {
    bench = props;
    return <original.Bench {...props} />;
  } };
});
vi.mock("../src/python/runner", () => ({ PythonRunner: class { run = run; } }));

const mission = missions.find(m => m.id === "restore-power")!;
const originalStarters = mission.starters;
const faults = [{ from: 2, to: 2, note: "Subtract in reverse." }];
afterEach(() => {
  mission.inspection = null;
  mission.starters = originalStarters;
  run.mockReset();
});

function game(clean = false) {
  const starter = "def difference(a, b):\n    return b - a\n";
  mission.starters = { guided: starter, standard: starter, challenge: starter };
  mission.inspection = { stated: !clean, faults: clean ? [] : faults };
  let save = reducer(emptySave(), {
    type: "start", missionId: mission.id, profile: { experience: "new", support: "guided", background: [] },
  });
  const actions: Action[] = [];
  function dispatch(action: Action) {
    actions.push(action);
    save = reducer(save, action);
  }
  const render = () => renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={dispatch} />);
  const html = render();
  return { render, html, actions, dispatch };
}

test("starts in Inspect with a read-only editor and the count banner", () => {
  const { html } = game();
  expect(html).toContain("There is exactly 1 fault in this change.");
  expect(html).toContain("Read only");
  expect(html).not.toContain("Reset code");
  expect(html).not.toContain("No faults");
});

test("Submit verdict is disabled until a line is flagged", () => {
  const { html } = game();
  expect(html).toMatch(/<button[^>]+disabled=""[^>]*>Submit verdict/);
  const flagged = renderToStaticMarkup(<InspectPanel mission={mission} flagged={[2]} feedback={null}
    onToggleLine={vi.fn()} onRun={vi.fn()} onVerdict={vi.fn()} />);
  expect(flagged).not.toMatch(/<button[^>]+disabled=""[^>]*>Submit verdict/);
});

test("a wrong verdict shows feedback and stays in Inspect", () => {
  const { render } = game();
  expect(bench.onVerdict([1])).toBe("1 of your flags is on code that already works.");
  expect(render()).toContain("Submit verdict");
});

test("a right verdict shows the notes and opens the editor", () => {
  const { render } = game();
  bench.onVerdict([2]);
  const html = render();
  expect(html).toContain("Subtract in reverse.");
  expect(html).toContain("Reset code");
});

test("No faults on a fault-free mission restores it, replay clears it", () => {
  const { render, html, actions, dispatch } = game(true);
  expect(html).toContain("No faults");
  bench.onVerdict([]);
  expect(actions).toContainEqual(expect.objectContaining({ type: "submitted", passed: true }));
  expect(render()).toContain("restored-box");
  dispatch({ type: "replay", missionId: mission.id });
  expect(render()).toContain("Submit verdict");
});

function result(): RunResult {
  return { checks: [], stdout: "", stdoutTruncated: false, events: [], error: null };
}

test("Inspect runs only the shared program without tests", () => {
  game();
  run.mockResolvedValue({ kind: "finished", result: result() });
  bench.onExecute("run");
  expect(run).toHaveBeenCalledWith(mission.starters.standard, "", "", expect.anything());
});

test("editing a correct line during repair fails the leave-correct check", async () => {
  const { render, actions } = game();
  bench.onVerdict([2]);
  bench.onEdit("def difference(a, b):  # changed\n    return a - b\n");
  render();
  const output = result();
  output.checks.push({ passed: true, label: "Example", hidden: false, detail: "" });
  run.mockResolvedValue({ kind: "finished", result: output });
  await bench.onExecute("submit");
  expect(output.checks).toContainEqual(expect.objectContaining({ label: LEAVE_CORRECT_LABEL, passed: false }));
  expect(actions.at(-1)).toMatchObject({ type: "submitted", passed: false });
});

test("Inspect explains startup, including an unavailable runtime", () => {
  const { html } = game();
  expect(html).toContain("Python is starting");
  expect(renderToStaticMarkup(<Bench {...bench} runnerStatus="unavailable" />)).toContain("Reload the page to try again");
  expect(renderToStaticMarkup(<Bench {...bench} runnerStatus="loading" busy="run" />)).toContain("Starting Python. The first run takes a few seconds.");
});
