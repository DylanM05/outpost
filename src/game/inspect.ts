import type { Fault, Inspection } from "../content/parse";
import type { CheckResult } from "../python/harness";

export interface VerdictScore {
  correct: boolean;
  found: number;
  missed: number;
  falseFlags: number;
}

function contains(fault: Fault, line: number) {
  return fault.from <= line && line <= fault.to;
}

export function scoreVerdict(faults: Fault[], flagged: number[]): VerdictScore {
  const found = faults.filter(f => flagged.some(line => contains(f, line))).length;
  const missed = faults.length - found;
  const falseFlags = flagged.filter(line => !faults.some(f => contains(f, line))).length;
  return { correct: !missed && !falseFlags, found, missed, falseFlags };
}

export function verdictFeedback(inspection: Inspection, score: VerdictScore): string {
  const { found, missed, falseFlags } = score;
  if (score.correct) return "That's it.";
  if (falseFlags) return `${falseFlags} of your flags ${falseFlags === 1 ? "is" : "are"} on code that already works.`;
  return inspection.stated ? `You've found ${found} of ${found + missed}.` : "There's still a fault you haven't flagged.";
}

function lines(source: string) {
  return source.split("\n").map((text, i) => ({ text: text.trimEnd(), number: i + 1 }))
    .filter(({ text }) => text && !/^\s*(#|\/\/|--)/.test(text));
}

export function changedOutsideFaults(starter: string, code: string, faults: Fault[]): number[] {
  const before = lines(starter), after = lines(code);
  const n = before.length, m = after.length;
  const faulty = before.map(line => faults.some(f => contains(f, line.number)));
  // Longest common subsequence. Break ties in favour of keeping correct lines
  // when the same text occurs both inside and outside a fault.
  const scores = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    const weight = n + 1 + Number(!faulty[i]);
    for (let j = m - 1; j >= 0; j--) {
      const match = before[i].text === after[j].text ? weight + scores[i + 1][j + 1] : 0;
      scores[i][j] = Math.max(match, scores[i + 1][j], scores[i][j + 1]);
    }
  }

  const changed = new Set<number>();
  let i = 0, j = 0;
  while (i < n || j < m) {
    const start = i, insertStart = j;
    while (i < n || j < m) {
      if (i < n && scores[i][j] === scores[i + 1][j]) {
        if (!faulty[i]) changed.add(before[i].number);
        i++;
      } else if (j < m && scores[i][j] === scores[i][j + 1]) {
        j++;
      } else break;
    }
    // A replacement belongs to the deleted lines. Only a pure insertion
    // needs an anchor, since it has no line number in the starter.
    if (i === start && j > insertStart) {
      const anchor = before[i]?.number ?? before.at(-1)?.number ?? 1;
      if (!faults.some(f => anchor >= f.from - 1 && anchor <= f.to + 1)) changed.add(anchor);
    }
    i++;
    j++;
  }
  return [...changed];
}

export const LEAVE_CORRECT_LABEL = "Leave the correct code as it was";

export function leaveCorrectCheck(inspection: Inspection, starter: string, code: string): CheckResult {
  const changed = changedOutsideFaults(starter, code, inspection.faults);
  let detail = "";
  if (changed.length === 1) detail = `Line ${changed[0]} already worked. Put it back the way it was.`;
  if (changed.length > 1) {
    const list = changed.slice(0, -1).join(", ") + " and " + changed.at(-1);
    detail = `Lines ${list} already worked. Put them back the way they were.`;
  }
  return { label: LEAVE_CORRECT_LABEL, passed: !changed.length, hidden: false, detail };
}
