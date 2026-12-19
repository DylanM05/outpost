import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { BenchProps } from "../src/components/Bench";
import { Game } from "../src/components/Game";
import { exportMessage, TerminalBench } from "../src/components/TerminalBench";
import { missions } from "../src/content";
import { emptySave } from "../src/game/save";

let bench: BenchProps | undefined;
vi.mock("../src/components/Bench", async importOriginal => {
  const original = await importOriginal<typeof import("../src/components/Bench")>();
  return { ...original, Bench: (props: BenchProps) => {
    bench = props;
    return null;
  } };
});

test("terminal missions offer Download files, disabled until the relay is ready", () => {
  const terminal = missions.find(m => m.kind === "terminal")!;
  const save = { ...emptySave(), profile: { experience: "new" as const, background: [], support: "standard" as const }, currentMission: terminal.id };
  renderToStaticMarkup(<Game save={save} profile={save.profile} dispatch={() => {}} />);
  expect(bench?.mission.id).toBe(terminal.id);
  const html = renderToStaticMarkup(<TerminalBench {...bench!} />);
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Download files<\/button>/);
});

test("the download message says what happened in plain words", () => {
  const reply = { name: "project.zip", data: null, leftOut: 0 };
  expect(exportMessage({ ...reply, status: "ok", data: "UEs=" })).toBe("Downloaded project.zip.");
  expect(exportMessage({ ...reply, status: "ok", data: "UEs=", leftOut: 1 })).toBe("Downloaded project.zip. 1 item you can't read was left out.");
  expect(exportMessage({ ...reply, status: "ok", data: "UEs=", leftOut: 2 })).toContain("2 items you can't read were left out.");
  expect(exportMessage({ ...reply, status: "too-big" })).toBe("Your files come to more than 5.0 MB zipped, too big to download. Remove large files and try again.");
  expect(exportMessage({ ...reply, status: "slow" })).toContain("took too long");
  expect(exportMessage({ ...reply, status: "failed" })).toBe("Your files couldn't be downloaded. Try again.");
});
