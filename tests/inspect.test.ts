import { expect, test } from "vitest";
import { changedOutsideFaults, leaveCorrectCheck, LEAVE_CORRECT_LABEL, scoreVerdict, verdictFeedback } from "../src/game/inspect";

const faults = [{ from: 3, to: 3, note: "a" }, { from: 6, to: 7, note: "b" }];
test("flags inside each range are correct", () => expect(scoreVerdict(faults, [3, 7])).toEqual({ correct: true, found: 2, missed: 0, falseFlags: 0 }));
test("a missed fault", () => expect(scoreVerdict(faults, [3])).toMatchObject({ correct: false, found: 1, missed: 1 }));
test("a flag on correct code", () => expect(scoreVerdict(faults, [1, 3, 6])).toMatchObject({ correct: false, falseFlags: 1 }));
test("no flags on a fault-free change is correct", () => expect(scoreVerdict([], []).correct).toBe(true));
test("any flag on a fault-free change is a false flag", () => expect(scoreVerdict([], [2])).toMatchObject({ correct: false, falseFlags: 1 }));
test("stated feedback gives the count, unstated doesn't", () => {
  expect(verdictFeedback({ stated: true, faults }, scoreVerdict(faults, [3]))).toBe("You've found 1 of 2.");
  expect(verdictFeedback({ stated: false, faults }, scoreVerdict(faults, [3]))).toBe("There's still a fault you haven't flagged.");
  expect(verdictFeedback({ stated: true, faults }, scoreVerdict(faults, [1, 2, 3, 6]))).toBe("2 of your flags are on code that already works.");
});

const starter = "def f(x):\n    a = x\n    b = a - 1\n    return b\n";
const fault = [{ from: 3, to: 3, note: "n" }];
test("editing only the fault line is clean", () => expect(changedOutsideFaults(starter, starter.replace("a - 1", "a + 1"), fault)).toEqual([]));
test("editing a correct line is reported", () => expect(changedOutsideFaults(starter, starter.replace("a = x", "a = x * 2"), fault)).toEqual([2]));
test("ignores shifted lines after an insertion inside a fault", () => {
  expect(changedOutsideFaults(starter, starter.replace("    b = a - 1\n", "    if a < 0:\n        a = 0\n    b = a + 1\n"), fault)).toEqual([]);
});
test("ignores blank lines, comments and trailing spaces", () => {
  expect(changedOutsideFaults(starter, "# mine\n" + starter.replace("a = x", "a = x   ").replace("a - 1", "a + 1") + "\n\n", fault)).toEqual([]);
});
test("an insertion far from any fault is reported at the starter line after it", () => {
  expect(changedOutsideFaults(starter, "x = 1\n" + starter, fault)).toEqual([1]);
});
test("leaveCorrectCheck names the lines", () => {
  const c = leaveCorrectCheck({ stated: true, faults: fault }, starter, starter.replace("a = x", "a = 2"));
  expect(c).toEqual({ label: LEAVE_CORRECT_LABEL, passed: false, hidden: false, detail: "Line 2 already worked. Put it back the way it was." });
});

test("replacing a distant line reports just that line", () => {
  expect(changedOutsideFaults("a\nb\nc\nd\ne", "x\nb\nc\nd\ne", [])).toEqual([1]);
});
test("preserves the correct copy when a repeated line is removed", () => {
  expect(changedOutsideFaults("a\nb\nb\nc", "a\nb\nc", [{ from: 2, to: 2, note: "" }])).toEqual([]);
});
test("reports all modified correct lines in order", () => {
  expect(leaveCorrectCheck({ stated: true, faults: fault }, starter, "a\nb\nc\nd").detail)
    .toBe("Lines 1, 2 and 4 already worked. Put them back the way they were.");
});
