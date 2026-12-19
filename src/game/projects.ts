import type { Mission } from "../content/parse";
import { trackOfRegion, type TrackId } from "../content/regions";
import { isOnRoute } from "../content/route";
import { followsRoute } from "./route";
import { isRestored, isUnlocked, skillReport } from "./rules";
import type { SaveData } from "./save";

export function projectPlan({
  missions, reviews, region, save, unlockAll = false,
}: {
  missions: Mission[];
  reviews: Mission[];
  region: string;
  save: SaveData;
  unlockAll?: boolean;
}) {
  const index = missions.findIndex((mission) => mission.region === region && mission.assessment);
  if (index < 0) return null;
  const project = missions[index];
  const track = trackOfRegion(region);
  // A main road project on the route counts only the road behind it, not
  // optional side trips. Side-trip plans and players off the route see everything.
  const roadOnly = followsRoute(save.profile) && isOnRoute(region);
  const earlier = missions.slice(0, index).filter((m) => trackOfRegion(m.region) === track && (!roadOnly || isOnRoute(m.region)));
  const available = (m: Mission) => isUnlocked(missions, save, missions.indexOf(m), unlockAll);
  const unfinished = earlier.filter((m) => !isRestored(save, m.id));
  const unlocked = available(project);
  const { report: reports } = pathProgress([...missions, ...reviews], save, track, unlockAll);
  const skills = reports.filter((skill) => project.skills.includes(skill.id)).map((skill) => {
    const options = earlier.filter((m) => !m.assessment && m.skills.includes(skill.id) && available(m));
    const practice = options.find((m) => !isRestored(save, m.id)) ?? options.at(-1);
    return { ...skill, practice };
  });
  return {
    project, skills, unlocked,
    completed: isRestored(save, project.id),
    next: unfinished.find(available),
    remaining: unfinished.length,
    proven: skills.filter((s) => s.evidence === "demonstrated" || s.evidence === "retained").length,
  };
}

export function pathProgress(
  catalog: Mission[], save: SaveData, track: TrackId | "all", unlockAll = false,
) {
  const campaign = catalog.filter((m) => !m.reviewSkill);
  const path = track === "all" ? campaign : campaign.filter((m) => trackOfRegion(m.region) === track);
  const ids = new Set(path.map((m) => m.id));
  const scoped = track === "all" ? catalog : catalog.filter((m) => ids.has(m.prerequisite ?? m.id));
  const report = skillReport(scoped, save).filter((s) => s.missions.some((m) => !m.reviewSkill));
  const remaining = path.filter((m) => !isRestored(save, m.id));
  const projects = path.filter((m) => m.assessment);
  const open = (m: Mission) => isUnlocked(campaign, save, campaign.indexOf(m), unlockAll);
  const practiced = new Set(report.filter((s) => s.evidence === "practiced").map((s) => s.id));
  const relevant = (m: Mission) => !m.assessment && m.skills.some((id) => practiced.has(id)) && open(m);
  const practice = remaining.find(relevant) ?? path.find(relevant);
  return {
    scoped, report, practice,
    repairsLeft: remaining.length,
    projectsLeft: projects.filter((m) => !isRestored(save, m.id)).length,
    totalProjects: projects.length,
    next: remaining.find(open),
  };
}
