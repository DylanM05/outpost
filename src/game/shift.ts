import type { Mission } from "../content/parse";
import { trackOfRegion, type TrackId } from "../content/regions";
import type { MaintenanceCall } from "./maintenance";
import { hasCleanCredit, type RpgState } from "./rpg";
import { campaignContinuation, isRestored, isUnlocked } from "./rules";
import type { SaveData } from "./save";

export type Assignment =
  | { kind: "maintenance"; call: MaintenanceCall }
  | { kind: "campaign" | "mastery" | "practice"; mission: Mission };

export function shiftAssignments({
  missions, current, track, calls, now, save, rpg,
}: {
  missions: Mission[];
  current: Mission;
  track: TrackId;
  calls: MaintenanceCall[];
  now: number;
  save: SaveData;
  rpg: RpgState;
}): Assignment[] {
  const result: Assignment[] = [];
  const due = calls.filter((call) => Date.parse(call.state.dueAt) <= now);
  const call = due.find((item) => item.state.active) ?? due[0];
  if (call) result.push({ kind: "maintenance", call });

  const index = missions.indexOf(current);
  const campaign = index >= 0 && !isRestored(save, current.id) && isUnlocked(missions, save, index)
    ? current
    : campaignContinuation(missions, save, current);
  if (campaign) result.push({ kind: "campaign", mission: campaign });

  const eligible = missions.filter((m) =>
    isRestored(save, m.id) && !hasCleanCredit(rpg, m.id, save.completions[m.id], m.kind),
  );
  const mastery = eligible.find((m) => trackOfRegion(m.region) === track) ?? eligible[0];
  if (mastery) result.push({ kind: "mastery", mission: mastery });
  if (!result.length && missions.length) {
    result.push({ kind: "practice", mission: index >= 0 ? current : missions[0] });
  }
  return result;
}
