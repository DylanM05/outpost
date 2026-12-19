import type { Explain } from "../content/explain";

export type SelfMark = "matched" | "partly" | "missed";

export interface ExplainRecord {
  choice: number;
  correct: boolean;
  written?: string;
  selfMark?: SelfMark;
  at: string;
}

export function isExplainRecord(value: unknown): value is ExplainRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Number.isInteger(record.choice) && (record.choice as number) >= 0 &&
    typeof record.correct === "boolean" &&
    (record.written === undefined || typeof record.written === "string") &&
    (record.selfMark === undefined || record.selfMark === "matched" || record.selfMark === "partly" || record.selfMark === "missed") &&
    typeof record.at === "string" && Number.isFinite(Date.parse(record.at));
}

export type ExplainStep =
  | { at: "write"; written: string }
  | { at: "choose"; written: string; choice: number | null }
  | { at: "checked"; written: string; choice: number; correct: boolean; selfMark?: SelfMark };

export type ExplainEvent =
  | { type: "type"; text: string }
  | { type: "show-choices" }
  | { type: "pick"; choice: number }
  | { type: "check"; explain: Explain }
  | { type: "self-mark"; mark: SelfMark }
  | { type: "try-again" };

export function initialStep(record?: ExplainRecord): ExplainStep {
  return record
    ? { at: "checked", written: record.written ?? "", choice: record.choice, correct: record.correct, ...(record.selfMark ? { selfMark: record.selfMark } : {}) }
    : { at: "write", written: "" };
}

export function explainStep(step: ExplainStep, event: ExplainEvent): ExplainStep {
  switch (event.type) {
    case "type":
      return step.at === "write" ? { ...step, written: event.text } : step;
    case "show-choices":
      return step.at === "write" ? { at: "choose", written: step.written, choice: null } : step;
    case "pick":
      return step.at === "choose" ? { ...step, choice: event.choice } : step;
    case "check":
      if (step.at !== "choose" || step.choice === null || !event.explain.options[step.choice]) return step;
      return { at: "checked", written: step.written, choice: step.choice, correct: event.explain.options[step.choice].correct };
    case "self-mark":
      return step.at === "checked" ? { ...step, selfMark: event.mark } : step;
    case "try-again":
      return step.at === "checked" ? { at: "choose", written: step.written, choice: null } : step;
  }
}

export function recordFor(step: Extract<ExplainStep, { at: "checked" }>, now: string): ExplainRecord {
  const written = step.written.trim();
  return {
    choice: step.choice,
    correct: step.correct,
    ...(written ? { written } : {}),
    ...(step.selfMark ? { selfMark: step.selfMark } : {}),
    at: now,
  };
}
