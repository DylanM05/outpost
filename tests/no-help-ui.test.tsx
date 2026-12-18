import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Game } from "../src/components/Game";
import { formatElapsed } from "../src/components/NoHelpTimer";
import { emptySave, type SaveData } from "../src/game/save";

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
    hintsRevealed: { "restore-power": 1 }, solutionsViewed: { "restore-power": true },
  };
  const html = renderToStaticMarkup(<Game save={save} profile={save.profile!} dispatch={() => {}} />);
  expect(html).not.toContain("solution-reveal");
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
