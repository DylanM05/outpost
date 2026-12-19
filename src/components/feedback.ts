import type { Mission } from "../content/parse";
import { comparePrediction } from "../game/predict";
import { passedAll, type CheckResult, type RunResult } from "../python/harness";
import type { RunOutcome } from "../python/runner";
import { parseExpectedGot } from "./Results";

// Progressive feedback for repeated failed submissions on one mission.
//
// The first failed Submit shows only the usual results. The second points at
// the first visible failure and says what kind of difference it is. From the
// third on, one concrete debugging step joins it, changing with each attempt
// so the same line isn't repeated. Run never advances the count, and nothing
// here reads hidden checks beyond the fact that one failed, or prints a
// prediction's expected output.

export interface SubmitFeedback {
  // How many failed submissions in a row this is, 2 or more.
  attempt: number;
  // Index of the check (code, terminal) or prediction line to highlight.
  spotlight: number | null;
  // The failing test's label, shown before the sentence.
  subject: { text: string; code: boolean } | null;
  focus: string;
  cue: string | null;
}

interface Attempt {
  missionId: string;
  mode: "run" | "submit";
  failedSubmits?: number;
}

// Failed submissions in a row for the mission just run. A Run carries the
// count forward without changing it; a pass, or another mission, resets it.
export function nextFailedSubmits(previous: Attempt | null, missionId: string, mode: Attempt["mode"], passed: boolean, savedFailures = 0): number {
  const before = previous?.missionId === missionId ? previous.failedSubmits ?? savedFailures : savedFailures;
  if (mode === "run") return before;
  return passed ? 0 : before + 1;
}

export function submitFeedback(
  mission: Mission,
  run: { mode: "run" | "submit"; outcome: RunOutcome; prediction?: string; failedSubmits?: number },
): SubmitFeedback | null {
  const attempt = run.failedSubmits ?? 0;
  if (run.mode !== "submit" || attempt < 2) return null;
  const { outcome } = run;
  if (outcome.kind === "timeout") {
    // Only a code mission's timeout is the player's own program.
    if (mission.kind !== "code") return null;
    return { attempt, spotlight: null, subject: null, focus: "Your program ran out of time, so a loop is probably not finishing.", cue: pick(attempt, TIMEOUT_CUES) };
  }
  // The runtime itself stopped: nothing the player wrote to point at.
  if (outcome.kind !== "finished") return null;
  const { result } = outcome;
  if (mission.kind === "predict") return predictFeedback(attempt, result, run.prediction ?? "");
  // A terminal mission's checks failing to run is a fault in the mission.
  if (mission.kind === "terminal" && result.error) return null;
  if (passedAll(result)) return null;
  if (result.error) return errorFeedback(attempt, mission, result);
  return checkFeedback(attempt, mission, result.checks);
}

function pick(attempt: number, cues: readonly string[]): string | null {
  return attempt < 3 ? null : cues[Math.min(attempt - 3, cues.length - 1)];
}

const TIMEOUT_CUES = [
  "Find the loop that should stop and print the value its condition tests on every pass. If that value never changes, the loop can't end.",
  "Check what moves the loop toward its end: a counter that's never increased, or a condition that stays true, keeps it running.",
  "Try the smallest input you can, so the loop only needs a pass or two, and watch whether it stops.",
];

function printFor(language: Mission["language"]): string {
  switch (language) {
    case "javascript":
    case "typescript":
      return "console.log";
    case "go":
      return "fmt.Println";
    case "c":
      return "printf";
    default:
      return "print";
  }
}

function errorFeedback(attempt: number, mission: Mission, result: RunResult): SubmitFeedback {
  const error = result.error!;
  const at = error.line ? `line ${error.line}` : "the line the error names";
  if (error.phase === "syntax") {
    return {
      attempt,
      spotlight: null,
      subject: null,
      focus: `The tests can't run until this error is fixed. Start at ${at}; the mistake is often there or on the line just above.`,
      cue: pick(attempt, [
        `Read ${at} and the line above it one character at a time. Match every opening bracket and quote with its closer, and check how each statement ends.`,
        "Compare the line with a similar one that works, in the starter code or the brief, and look for the first character that differs.",
        "Comment out the newest lines you added until the error goes away. The last thing you took out holds the mistake.",
      ]),
    };
  }
  if (mission.language === "sql") {
    return {
      attempt,
      spotlight: null,
      subject: null,
      focus: `The query stopped at ${at} before the tests could finish.`,
      cue: pick(attempt, [
        "Compare every table and column name in the query with the schema above, letter by letter.",
        "Run only the FROM and its joins with SELECT *, then add the other clauses back one at a time.",
        "Cut the query down to the smallest version that still gives this error, and fix that first.",
      ]),
    };
  }
  const print = printFor(mission.language);
  return {
    attempt,
    spotlight: null,
    subject: null,
    focus: `Your code stopped at ${at} before the tests could finish.`,
    cue: pick(attempt, [
      `Just before ${at}, ${print} each value that line uses. One of them isn't what you expect.`,
      `Work out which condition let the code reach ${at} with that value, and check it with a ${print} as well.`,
      "Call your code with the smallest input that still causes the error, so there's only one value to follow.",
    ]),
  };
}

function checkFeedback(attempt: number, mission: Mission, checks: CheckResult[]): SubmitFeedback | null {
  const terminal = mission.kind === "terminal";
  const index = checks.findIndex((c) => !c.passed && !c.hidden);
  if (index === -1) {
    if (!checks.some((c) => !c.passed)) return null;
    return terminal
      ? {
          attempt,
          spotlight: null,
          subject: null,
          focus: "Every visible check passes, so a hidden check is looking at something more: an exact name, a permission, or a file left behind.",
          cue: pick(attempt, [
            "Reread the job in the brief and list every detail it asks for. Confirm each one in the terminal with ls -la or cat.",
            "Look for leftovers: temporary files, a copy in the wrong folder, or a name that differs only in capital letters.",
            "Pick the one detail you're least sure of and check just that, before changing anything else.",
          ]),
        }
      : {
          attempt,
          spotlight: null,
          subject: null,
          focus: "Every visible test passes, so a hidden test is trying a case the examples don't show.",
          cue: pick(attempt, [
            "List the unusual inputs this task allows: empty, zero, negative, a single item, a tie, the last item. Trace your code through each one.",
            "Look at each comparison in your code. Would it still be right with < instead of <=, or at the very first or last item?",
            "Pick the edge case most likely to break your code and test just that one with Run before you submit again.",
          ]),
        };
  }
  const check = checks[index];
  const diff = check.detail ? parseExpectedGot(check.detail) : null;
  const subject = { text: check.label, code: !terminal };
  if (terminal) {
    return {
      attempt,
      spotlight: index,
      subject,
      focus: "It's the first check that failed. Read what it looks for before changing anything else.",
      cue: pick(attempt, [
        "Look at exactly what this check inspects. Use ls -la, cat or pwd to see the state it finds, rather than what you meant to make.",
        "Compare one detail at a time: the path, the spelling and capital letters of each name, then the contents.",
        "Do only the step this check needs, then press Check to confirm it alone before you go on.",
      ]),
    };
  }
  const sql = mission.language === "sql";
  return {
    attempt,
    spotlight: index,
    subject,
    focus: diff ? discrepancy(diff.expected, diff.got, sql) : "It's the first test that failed. Read its message before changing anything else.",
    cue: pick(attempt, sql
      ? [
          "Run a smaller version of the query and add one clause back at a time. Note which clause changes the rows away from what this test expects.",
          "Check each WHERE, JOIN and GROUP BY condition against a row this test cares about: should that row be kept, and is it?",
          "Narrow it down: find the one row or value that's wrong and work out which clause decides it.",
        ]
      : [
          `Follow this one test through your code. ${capital(printFor(mission.language))} the variable that builds the result at each step, and find the first step where it stops heading toward the expected value.`,
          "Check each if and loop condition this test passes through. Is it true or false for this input, and is that what you meant?",
          "Narrow it down: find the smallest input that still fails the same way, and fix that case first.",
        ]),
  };
}

function predictFeedback(attempt: number, result: RunResult, prediction: string): SubmitFeedback | null {
  // The program itself failing is a fault in the mission.
  if (result.error) return null;
  const comparison = comparePrediction(prediction, result.stdout);
  if (comparison.passed || comparison.predictedCount === 0) return null;
  const index = comparison.lines.findIndex((line) => !line.matches);
  if (index === -1) return null;
  const line = index + 1;
  const missing = comparison.lines[index].predicted === null;
  const extra = index >= comparison.expectedCount;
  return {
    attempt,
    spotlight: index,
    subject: null,
    focus: missing
      ? `Your first ${index} ${index === 1 ? "line matches" : "lines match"}, so start right after them: the program prints more than your prediction.`
      : extra
        ? `Every line the program prints matches, so start at line ${line}: the program stops before it.`
        : `Start at line ${line} of your prediction, the first one that doesn't match.`,
    cue: pick(attempt, [
      `Trace the program on paper with one column per variable and one row per line it runs. Stop at the print that makes line ${line} and read the values from your table.`,
      `Check the condition or loop around the print for line ${line}: is it true at that moment, and how many times has the loop run so far?`,
      `Predict only up to line ${line} and check that much first. Add the rest once those lines match.`,
    ]),
  };
}

function capital(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const EMPTY = new Set(["None", "null", "undefined", "nil", "NULL", "<nil>"]);
const BOOLEANS = new Set(["True", "False", "true", "false"]);

// Names the kind of difference between expected and got without restating them.
export function discrepancy(expected: string, got: string, sql = false): string {
  if (EMPTY.has(got) && !EMPTY.has(expected)) {
    return sql
      ? "Your query gave NULL where a value is expected. Check the join or column that produces it."
      : "Your code gave back nothing. Check that every path through it ends in a return with a value.";
  }
  if (BOOLEANS.has(expected) && BOOLEANS.has(got)) {
    return "Your result is the opposite true or false value, so a condition is deciding the wrong way.";
  }
  const e = Number(expected), g = Number(got);
  if (expected.trim() !== "" && got.trim() !== "" && Number.isFinite(e) && Number.isFinite(g)) {
    if (Math.abs(g - e) === 1) return "Your result is off by one. Check where counting starts and whether a boundary should be included.";
    return g > e ? "Your result is too large." : "Your result is too small.";
  }
  if (unquote(expected) === unquote(got)) {
    return "The value looks right but its type differs: one is text and the other isn't.";
  }
  if (expected.toLowerCase() === got.toLowerCase()) return "Only capital letters differ.";
  if (squash(expected) === squash(got)) return "Only the spacing differs.";
  const expectedItems = items(expected), gotItems = items(got);
  if (expectedItems !== null && gotItems !== null) {
    if (expectedItems !== gotItems) {
      return `Your result has ${gotItems} ${gotItems === 1 ? "item" : "items"} where ${expectedItems} ${expectedItems === 1 ? "is" : "are"} expected.`;
    }
    return "Your result has the right number of items, but at least one of them differs.";
  }
  return "Compare Expected and Got from the left and find the first place they differ.";
}

function unquote(text: string): string {
  return text.trim().replace(/^(['"`])(.*)\1$/s, "$2");
}

function squash(text: string): string {
  return text.replace(/\s+/g, "");
}

// Top-level items in a list, tuple, or set literal; null for anything else.
function items(text: string): number | null {
  const t = text.trim();
  const open = t[0], close = t.at(-1);
  if (!((open === "[" && close === "]") || (open === "(" && close === ")") || (open === "{" && close === "}"))) return null;
  const inner = t.slice(1, -1).trim();
  if (!inner) return 0;
  let depth = 0, count = 1, quote: string | null = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === "'" || ch === '"') quote = ch;
    else if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth--;
    else if (ch === "," && depth === 0) count++;
  }
  // A trailing comma, as in a one-item tuple, doesn't add an item.
  if (inner.endsWith(",")) count--;
  return count;
}
