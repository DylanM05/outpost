import { groupSystems, parseMission, type Mission, type System } from "./parse";
import { REGIONS, trackOfRegion } from "./regions";
import practiceAgent from "./agent/agent.py?raw";

const files = import.meta.glob<string>("./act*/*.md", { query: "?raw", import: "default", eager: true });

// Regions play in order. Within a region, file names set the order: the
// number is the system, the letter the mission within it
// ("03b-trace-the-readings.md").
export const missions = REGIONS.flatMap((region) =>
  Object.keys(files)
    .filter((path) => path.startsWith(`./${region.id}/`))
    .sort()
    .map((path) => parseMission(files[path], path, region.id)),
);

// The finale builds on the last submitted terminal checkpoint. For a direct
// jump without a checkpoint, replay the earlier fieldlog example in a subshell.
// The release assessment gets no example: it would hand over a finished project.
const field = missions.filter(m => m.region === "act49" && m.kind === "terminal");
for (const [i, mission] of field.entries()) {
  mission.projectCheckpoint = true;
  if (!i) continue;
  const previous = field[i - 1];
  mission.workspaceFrom = previous.id;
  if (mission.assessment) continue;
  mission.setup = [
    "if [ ! -d ~/project ]; then", "(", previous.setup, previous.solution, ")", "fi",
    mission.setup,
  ].join("\n");
}

// The agentic path's terminal missions need the practice agent. Root setup runs
// on every visit, so it's there for a returning player too. The mission's own
// root setup then says what the agent will do with a brief.
const installAgent = `cat > /usr/local/bin/agent <<'OUTPOST_AGENT'\n${practiceAgent}OUTPOST_AGENT\nchmod 755 /usr/local/bin/agent\n`;
for (const mission of missions) {
  if (mission.kind === "terminal" && trackOfRegion(mission.region) === "agents") mission.rootSetup = installAgent + mission.rootSetup;
}

export const missionsById = new Map(missions.map((m) => [m.id, m]));

export const systems = groupSystems(missions);

export function systemOf(mission: Mission): System {
  return systems.find((s) => s.missions.includes(mission))!;
}

export function systemsIn(region: string): System[] {
  return systems.filter((s) => s.region === region);
}

const reviewFiles = import.meta.glob<string>("./maintenance/*.md", { query: "?raw", import: "default", eager: true });
export const reviewMissions = Object.keys(reviewFiles).sort().map((path) => parseMission(reviewFiles[path], path));
export const allMissions = [...missions, ...reviewMissions];

// The region a mission belongs to on the map. Maintenance calls take the
// region of the lesson they review.
export function regionOf(mission: Mission): string {
  return (mission.reviewSkill ? missionsById.get(mission.prerequisite ?? "")?.region : mission.region) || REGIONS[0].id;
}
