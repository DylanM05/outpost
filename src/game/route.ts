import { trackOfRegion } from "../content/regions";
import type { Mission } from "../content/parse";
import { JOB_READY_ROUTE, isOnRoute, type RouteStop } from "../content/route";
import { isRestored, isUnlocked } from "./rules";
import type { Profile, SaveData } from "./save";

export function followsRoute(profile: Profile | null): boolean {
  return profile?.route !== "off";
}

export interface RouteProgress {
  stopsDone: number;
  stopsTotal: number;
  missionsDone: number;
  missionsTotal: number;
  current: RouteStop | null;
  next: Mission | null;
  finished: boolean;
}

export function routeProgress(missions: Mission[], save: SaveData, unlockAll = false): RouteProgress {
  let stopsDone = 0;
  let missionsDone = 0;
  let missionsTotal = 0;
  let current: RouteStop | null = null;
  let next: Mission | null = null;
  for (const stop of JOB_READY_ROUTE) {
    const group = missions.filter(m => m.region === stop.region);
    const remaining = group.filter(m => !isRestored(save, m.id));
    missionsTotal += group.length;
    missionsDone += group.length - remaining.length;
    if (!group.length) continue;
    if (!remaining.length) stopsDone++;
    else current ??= stop;
    next ??= remaining.find(m => isUnlocked(missions, save, missions.indexOf(m), unlockAll)) ?? null;
  }
  return { stopsDone, stopsTotal: JOB_READY_ROUTE.length, missionsDone, missionsTotal, current, next, finished: !current };
}

// SQL I is a stop on the road and the opening of the SQL path. Someone who
// chose SQL first finishes the act they're in before joining the road.
function stayInRegion(current: Mission): boolean {
  return !isOnRoute(current.region) || trackOfRegion(current.region) !== trackOfRegion(JOB_READY_ROUTE[0].region);
}

export function routeNext(missions: Mission[], save: SaveData, current: Mission, unlockAll = false): Mission | null {
  if (stayInRegion(current)) {
    const local = missions.find((m, i) => m.region === current.region &&
      !isRestored(save, m.id) && isUnlocked(missions, save, i, unlockAll));
    if (local) return local;
  }
  return routeProgress(missions, save, unlockAll).next;
}

// The briefing pager moves one lesson at a time, including completed lessons.
// Check locks against the full catalog even when skipping optional regions.
export function adjacentMission(
  missions: Mission[], save: SaveData, current: Mission, direction: -1 | 1, unlockAll = false,
): Mission | null {
  const index = missions.indexOf(current);
  if (index === -1) return null;
  const road = followsRoute(save.profile) && isOnRoute(current.region);
  if (road) {
    // The road's own order, because SQL I sits in another path.
    const stops = JOB_READY_ROUTE.flatMap(stop => missions.filter(m => m.region === stop.region));
    const candidate = stops[stops.indexOf(current) + direction];
    if (!candidate) return null;
    if (isUnlocked(missions, save, missions.indexOf(candidate), unlockAll)) return candidate;
    if (trackOfRegion(candidate.region) === trackOfRegion(current.region)) return null;
  }
  for (let i = index + direction; i >= 0 && i < missions.length; i += direction) {
    const candidate = missions[i];
    if (trackOfRegion(candidate.region) !== trackOfRegion(current.region)) return null;
    return isUnlocked(missions, save, i, unlockAll) ? candidate : null;
  }
  return null;
}
