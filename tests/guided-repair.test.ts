import { expect, test } from "vitest";
import { parseMission } from "../src/content/parse";

function lesson(edit: string, solution = "def read(x):\n    return x", language = "diff") {
  const fence = "```";
  return parseMission(`---
id: read-sensor
title: Read a sensor
system: Sensors
symbol: instrument
scene: tests
skills: functions
---
## Briefing
The display is offline.
## Objective
Return the reading.
## Concept
A function can return its argument.
## Hints
1. Check the value you return.
## Starter: guided
${fence}${language}
${edit}
${fence}
## Starter
${fence}python
def read(x): pass
${fence}
## Checks
${fence}python
expect("reading", lambda: get("read")(7), 7)
${fence}
## Solution
${fence}python
${solution}
${fence}
## Restored
The display works.
`, "sensor.md");
}

test("a Guided edit changes only the requested lines and preserves literal replacement text", () => {
  const m = lesson("-    return x\n+    # $& $1\n+    return 0");
  expect(m.starters.guided).toBe("def read(x):\n    # $& $1\n    return 0\n");
  expect(m.starters.standard).toBe("def read(x): pass\n");
  expect(m.starters.challenge).toBe("def read(x): pass\n");
  expect(m.solution).toBe("def read(x):\n    return x\n");
});

test("a neighboring line disambiguates a repeated statement at the start of a file", () => {
  const m = lesson("-def read(x):\n-    return x\n+def read(x):\n+    return 0",
    "def read(x):\n    return x\n\ndef echo(x):\n    return x");
  expect(m.starters.guided).toBe("def read(x):\n    return 0\n\ndef echo(x):\n    return x\n");
});

test("ordinary Guided fences are literal programs", () => {
  expect(lesson("-1\n+2", "0", "python").starters.guided).toBe("-1\n+2\n");
});

test.each([
  ["no original", "+replacement", "x"],
  ["no replacement", "-x", "x"],
  ["reversed", "+replacement\n-x", "x"],
  ["interleaved", "-x\n+y\n-z", "x\nz"],
  ["unchanged", "-x\n+x", "x"],
  ["out of date", "-x\n+y", "z"],
  ["partial line", "-x\n+y", "    x"],
  ["repeated", "-x\n+y", "x\nx"],
])("rejects a Guided edit with %s and names the lesson", (_, edit, solution) => {
  expect(() => lesson(edit, solution)).toThrow(/^sensor\.md: Guided diff/);
});
