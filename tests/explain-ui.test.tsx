import { readFileSync } from "node:fs";
import { RestoredBanner } from "../src/components/Results";
import { missionsById } from "../src/content";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ExplainIt } from "../src/components/ExplainIt";
import type { Explain } from "../src/content/explain";
import { explainStep, initialStep, recordFor } from "../src/game/explain";

const prompt: Explain = {
  question: "What happens when you read a missing key?",
  model: "There is no count to read.",
  options: [
    { text: "It returns zero.", correct: false, whyNot: "There is no default." },
    { text: "It raises a `KeyError`.", correct: true, whyNot: "" },
    { text: "It creates the key.", correct: false, whyNot: "Reading a key does not add it." },
  ],
};
const at = "2026-12-18T00:00:00.000Z";

test("write, choose, check and retry preserve the writing", () => {
  let step = initialStep();
  step = explainStep(step, { type: "type", text: "  it crashes " });
  step = explainStep(step, { type: "show-choices" });
  expect(explainStep(step, { type: "check", explain: prompt })).toEqual(step);
  step = explainStep(step, { type: "pick", choice: 0 });
  step = explainStep(step, { type: "check", explain: prompt });
  if (step.at !== "checked") throw new Error("Expected feedback");
  expect(recordFor(step, at)).toEqual({ choice: 0, correct: false, written: "it crashes", at });
  step = explainStep(step, { type: "self-mark", mark: "partly" });
  if (step.at !== "checked") throw new Error("Expected self-mark");
  expect(recordFor(step, at).selfMark).toBe("partly");
  expect(explainStep(step, { type: "try-again" })).toEqual({ at: "choose", written: "  it crashes ", choice: null });
});

test("a correct answer can be checked without storing blank writing", () => {
  const choose = explainStep({ at: "write", written: "  " }, { type: "show-choices" });
  const picked = explainStep(choose, { type: "pick", choice: 1 });
  const checked = explainStep(picked, { type: "check", explain: prompt });
  if (checked.at !== "checked") throw new Error("Expected feedback");
  expect(recordFor(checked, at)).toStrictEqual({ choice: 1, correct: true, at });
});

test("first time, the prompt opens with the optional writing step before choices", () => {
  const html = renderToStaticMarkup(<ExplainIt explain={prompt} firstTime onSave={() => {}} />);
  expect(html).toContain('<details class="explain-it" open="">');
  expect(html).toContain("It never affects your progress.");
  expect(html).toContain("In your own words (optional)");
  expect(html).toContain("Show choices");
  expect(html).not.toContain("radio");
  expect(html).not.toContain(prompt.model);
});

test("a saved answer starts closed with the model and the picked option's reason", () => {
  const html = renderToStaticMarkup(
    <ExplainIt explain={prompt} record={{ choice: 0, correct: false, at }} firstTime={false} onSave={() => {}} />,
  );
  expect(html).not.toContain('open=""');
  expect(html).not.toContain("It never affects your progress.");
  expect(html).toContain("Not quite.");
  expect(html).toContain(prompt.options[0].whyNot);
  expect(html).toContain("<code>KeyError</code>");
  expect(html).toContain(prompt.model);
  expect(html).not.toContain("I said that");
});

test("options render markdown, but writing stays plain text with its self-mark", () => {
  const record = { choice: 1, correct: true, written: "<b>fails</b>", selfMark: "matched", at } as const;
  const html = renderToStaticMarkup(
    <ExplainIt explain={prompt} record={record} firstTime={false} onSave={() => {}} />,
  );
  expect(html).toContain("Right.");
  expect(html).toContain("<code>KeyError</code>");
  expect(html).toContain("&lt;b&gt;fails&lt;/b&gt;");
  expect(html).toContain('aria-pressed="true">I said that');
  expect(html).toContain("Try again");
});

test("the prompt comes after the next mission button, so it never blocks", () => {
  const html = renderToStaticMarkup(
    <RestoredBanner mission={missionsById.get("restart-outpost")!} systemOnline
      next={missionsById.get("plan-the-survey")!} onOpen={() => {}}>
      <ExplainIt explain={prompt} firstTime onSave={() => {}} />
    </RestoredBanner>,
  );
  expect(html.indexOf("Next mission")).toBeGreaterThan(-1);
  expect(html.indexOf("Next mission")).toBeLessThan(html.indexOf("explain-it"));
});

test("terminal bench forwards the prompt", () => {
  const source = readFileSync("src/components/TerminalBench.tsx", "utf8");
  expect(source).toMatch(/<RestoredBanner[\s\S]*?>\s*\{props\.afterRestored\}/);
});
