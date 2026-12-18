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
