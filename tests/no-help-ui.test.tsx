import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { emptyRpgState } from "../src/game/rpg";
import { Game } from "../src/components/Game";
import { formatElapsed, startVisibleTimer } from "../src/components/NoHelpTimer";
import { SkillsDialog } from "../src/components/SkillsDialog";
import { missions, reviewMissions } from "../src/content";
import { blindReplayMissions } from "../src/game/rules";
import { emptySave, reducer, type Completion, type SaveData } from "../src/game/save";

test("formatElapsed shows minutes and padded seconds", () => {
  expect(formatElapsed(0)).toBe("0:00");
  expect(formatElapsed(65)).toBe("1:05");
  expect(formatElapsed(3600)).toBe("60:00");
});

test("with no-help on, the support picker is locked and explains why", () => {
  const save = { ...emptySave(), profile: { experience: "new" as const, background: [], support: "guided" as const }, currentMission: "restore-power", noHelp: { enabled: true, timer: false } };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("No-help mode is on: every mission starts from Challenge.");
  expect(html).toMatch(/<select[^>]*disabled=""/);
  expect(html).toContain("Hints unlock after your second submission");
  expect(html).not.toContain("scan-trigger");
});

test("switching modes hides previously opened solutions, hints and active scans", () => {
  const save: SaveData = {
    ...emptySave(), profile: { experience: "new", background: [], support: "guided" },
    currentMission: "restore-power", noHelp: { enabled: true, timer: true },
    rpg: { ...emptyRpgState(), scanActiveFor: "restore-power" },
    hintsRevealed: { "restore-power": 1 }, solutionsViewed: { "restore-power": true },
  };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).not.toContain("solution-reveal");
  expect(html).not.toContain("scan-active-note");
  expect(html.split('class="hints"')[1].split("</section>")[0]).not.toContain("<ol>");
  expect(html.match(/class="no-help-timer"/g)).toHaveLength(1);
});

test("the timer requires both no-help and the timer setting", () => {
  const render = (enabled: boolean, timer: boolean) => {
    const save: SaveData = { ...emptySave(), profile: { experience: "new", background: [], support: "guided" }, noHelp: { enabled, timer } };
    return renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  };
  expect(render(true, true)).toContain('class="no-help-timer"');
  expect(render(false, true)).not.toContain('class="no-help-timer"');
  expect(render(true, false)).not.toContain('class="no-help-timer"');
});

const done = (overrides: Partial<Completion> = {}): Completion => ({
  support: "challenge", hintsUsed: 0, submits: 1, at: "2026-12-01T00:00:00.000Z", viaAssessment: false, ...overrides,
});
function finishedAct1(): SaveData {
  return {
    ...emptySave(), profile: { experience: "new", background: [], support: "guided" },
    completions: Object.fromEntries(blindReplayMissions(missions, "act1").map(m => [m.id, [done()]])),
  };
}

test("a finished region offers a blind replay", () => {
  const save = finishedAct1();
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("Blind replay this region");
});

test("an active run shows progress and a way out", () => {
  const save = reducer(finishedAct1(), { type: "blind-start", region: "act1", missionIds: blindReplayMissions(missions, "act1").map((m) => m.id) });
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toMatch(/Blind replay: Kestrel Ridge · 0\/\d+ passed/);
  expect(html).toContain("End replay");
  expect(html).toMatch(/<input type="checkbox"[^>]*disabled=""[^>]*checked=""/);
  expect(html).not.toContain('class="repair done current"');
  expect(html).not.toContain("Replaying replaces your draft");
});

test("Skills shows the no-help pass rate", () => {
  const save = { ...finishedAct1(), noHelpStarted: { a: "2026-12-20T10:00:00.000Z", b: "2026-12-20T10:00:00.000Z" }, completions: { a: [done({ noHelp: true })] } };
  const html = renderToStaticMarkup(
    <SkillsDialog open missions={missions} reviews={reviewMissions} save={save} onClose={() => {}} onOpen={() => {}} />,
  );
  expect(html).toContain("No-help practice: 1 of 2 missions passed cleanly");
});

test("finishing the last mission offers Finish replay and reports the run result", () => {
  const missionId = missions[0].id;
  const during = reducer(finishedAct1(), { type: "blind-start", region: "act1", missionIds: [missionId] });
  const passed = reducer(during, { type: "submitted", missionId, passed: true, support: "challenge", alsoRestores: [], noHelp: true });
  const render = (save: SaveData) => renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(render(passed)).toContain("Finish replay");
  expect(render(passed)).not.toContain("Replay this mission");
  expect(render(reducer(passed, { type: "blind-end" }))).toContain("Blind replay finished: 1 of 1 clean, 1 passed.");
});

test("the timer excludes hidden intervals and starts a new visit at zero", () => {
  vi.useFakeTimers();
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", page);
  const tick = vi.fn();
  try {
    const stop = startVisibleTimer(tick);
    vi.advanceTimersByTime(2500);
    page.visibilityState = "hidden";
    page.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(60000);
    expect(tick).toHaveBeenLastCalledWith(2);
    page.visibilityState = "visible";
    page.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(500);
    expect(tick).toHaveBeenLastCalledWith(3);
    stop();
    vi.advanceTimersByTime(5000);
    expect(tick).toHaveBeenLastCalledWith(3);
    const stopNext = startVisibleTimer(tick);
    expect(tick).toHaveBeenLastCalledWith(0);
    stopNext();
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

test("an attempt started with help says it will not count as a no-help pass", () => {
  const drafted = reducer(finishedAct1(), { type: "edit", missionId: "restore-power", code: "draft" });
  const unfinished = { ...drafted, completions: {} };
  const save = { ...reducer(unfinished, { type: "set-no-help", enabled: true, timer: false }), currentMission: "restore-power" };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).toContain("You started this attempt with help");
  expect(html).toContain("Reset the code to start over without help.");
});

test("blind replay hides a saved Explain it answer until the mission is passed again", () => {
  const ids = blindReplayMissions(missions, "act1").map(m => m.id);
  const finished = { ...finishedAct1(), currentMission: "restart-outpost",
    explanations: { "restart-outpost": { choice: 0, correct: true, written: "SECRET OLD ANSWER", at: "2026-12-01T00:00:00.000Z" } } };
  const before = renderToStaticMarkup(<Game save={finished} profile={finished.profile!} dispatch={() => {}} />);
  expect(before).toContain("explain-it");
  const during = { ...reducer(finished, { type: "blind-start", region: "act1", missionIds: ids, now: "2026-12-20T10:00:00.000Z" }), currentMission: "restart-outpost" };
  expect(renderToStaticMarkup(<Game save={during} profile={during.profile!} dispatch={() => {}} />)).not.toContain("explain-it");
});
