export const COMMENDATION_IDS = [
  "first-light",
  "system-online",
  "act-restored",
  "boss-slayer",
  "multi-track",
  "polyglot",
  "sharpshooter-5",
  "sharpshooter-15",
  "streak-7",
  "retention-steward",
  "crate-cracker",
  "level-10",
] as const;

export type CommendationId = (typeof COMMENDATION_IDS)[number];

export interface CommendationDef {
  id: CommendationId;
  name: string;
  description: string;
  title: string | null;
}

export const COMMENDATIONS: readonly CommendationDef[] = [
  {
    id: "first-light",
    name: "First Light",
    description: "Complete your first outpost repair.",
    title: "Spark Starter",
  },
  {
    id: "system-online",
    name: "Full Circuit",
    description: "Bring an entire outpost system online.",
    title: null,
  },
  {
    id: "act-restored",
    name: "Sector Restored",
    description: "Bring every system in any act online.",
    title: "Sector Responder",
  },
  {
    id: "boss-slayer",
    name: "Crisis Contained",
    description: "Contain your first act Crisis Boss encounter.",
    title: "Crisis Specialist",
  },
  {
    id: "multi-track",
    name: "Cross-Trained",
    description: "Complete missions across two or more language paths.",
    title: null,
  },
  {
    id: "polyglot",
    name: "Four-Stack Engineer",
    description: "Complete at least one mission in Python, JS, TS, and SQL.",
    title: "Polyglot Tech",
  },
  {
    id: "sharpshooter-5",
    name: "Steady Hands",
    description: "Reach a 5-deploy Clean Spree.",
    title: null,
  },
  {
    id: "sharpshooter-15",
    name: "Zero-Defect Streak",
    description: "Reach a 15-deploy Clean Spree.",
    title: "Precision Operator",
  },
  {
    id: "streak-7",
    name: "Seven-Day Watch",
    description: "Maintain a 7-day engineering streak.",
    title: null,
  },
  {
    id: "retention-steward",
    name: "Long Memory",
    description: "Earn your first Retained skill in spaced maintenance.",
    title: "Retention Steward",
  },
  {
    id: "crate-cracker",
    name: "Supply Scavenger",
    description: "Open 5 Supply Crates.",
    title: null,
  },
  {
    id: "level-10",
    name: "Veteran of the Ridge",
    description: "Reach Engineer Level 10.",
    title: "Ridge Veteran",
  },
];

export function isCommendationId(value: unknown): value is CommendationId {
  return typeof value === "string" && (COMMENDATION_IDS as readonly string[]).includes(value);
}

export function titleForCommendation(id: string | null | undefined): string | null {
  if (!id || !isCommendationId(id)) return null;
  return COMMENDATIONS.find((c) => c.id === id)?.title ?? null;
}
