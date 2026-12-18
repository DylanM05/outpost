import { expect, test } from "vitest";
import { parseMission } from "../src/content/parse";

function mission(explain: string | null, assessment = true) {
  const fence = "```";
  return parseMission(`---
id: count
title: Count errors
system: Logs
symbol: instrument
scene: tests
skills: functions
assessment: ${assessment}
---
## Briefing
Read the log.
## Objective
Count errors.
## Concept
Use a dictionary.
## Hints
1. Check the key.
## Starter
${fence}python
${fence}
## Checks
${fence}python
check("counts", lambda: True)
${fence}
## Solution
${fence}python
errors = {}
${fence}
## Restored
The log is ready.
${explain === null ? "" : "## Explain\n" + explain}`, "count.md");
}

const VALID = `What happens if you delete the \`if system in errors\` check?

Model answer: The first error raises a \`KeyError\`.
There is no count yet.

1. Every count starts from 0 automatically.
   Why not: A plain dictionary has no default value.
2. (correct) The first error for each system raises a \`KeyError\`.
3. Each count resets to 1.
   Why not: That would take an assignment.
4. Warnings count too.
   Why not: The loop skips warnings.`;

test("an explain section parses into a question, model answer and options", () => {
  const prompt = mission(VALID).explain!;
  expect(prompt.question).toBe("What happens if you delete the `if system in errors` check?");
  expect(prompt.model).toBe("The first error raises a `KeyError`.\nThere is no count yet.");
  expect(prompt.options.map(o => o.correct)).toEqual([false, true, false, false]);
  expect(prompt.options[0].whyNot).toBe("A plain dictionary has no default value.");
  expect(prompt.options[1]).toEqual({
    text: "The first error for each system raises a `KeyError`.", correct: true, whyNot: "",
  });
});

test("missions without an explain section have no prompt", () => {
  expect(mission(null).explain).toBeUndefined();
});

test("only assessments can include an explain section", () => {
  expect(() => mission(VALID, false)).toThrow(/assessment/);
});

test.each([
  ["no model answer", VALID.replace("Model answer:", ""), /needs a "Model answer:"/],
  ["empty model", VALID.replace(/: The first[^]*?yet\./, ":"), /needs a "Model answer:"/],
  ["two correct options", VALID.replace("1. ", "1. (correct) "), /exactly one \(correct\) option/],
  ["no correct option", VALID.replace("(correct) ", ""), /exactly one \(correct\) option/],
  ["missing reason", VALID.replace(/   Why not: That.*/, ""), /option 3 needs a "Why not:" line/],
  ["reason on correct option", VALID.replace("3. ", "   Why not: No.\n3. "), /the correct option can't have "Why not:"/],
  ["two options", VALID.split("\n3.")[0], /3 or 4 options/],
  ["five options", VALID + "\n5. Extra.\n   Why not: No.", /3 or 4 options/],
  ["no question", VALID.slice(VALID.indexOf("Model answer:")), /needs a question before "Model answer:"/],
  ["empty option", VALID.replace(/4\. Warnings.*/, "4. "), /option 4 needs text/],
])("an explain section with %s fails to load", (_, broken, error) => {
  expect(() => mission(broken)).toThrow(error);
});
