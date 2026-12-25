import { INSERTED_CHECKPOINTS, MOVED_SIDE_PROJECTS, isOnRoute } from "../content/route";
import type { Mission, SupportLevel, System } from "../content/parse";
import { regionMeta, trackOfRegion, type TrackId } from "../content/regions";
import { SKILLS, type SkillId } from "../content/skills";
import type { Completion, Experience, Profile, SaveData } from "./save";
import { followsRoute, routeNext } from "./route";

export const SUPPORT_FOR_EXPERIENCE: Record<Experience, SupportLevel> = {
  new: "guided",
  tutorials: "standard",
  "small-programs": "challenge",
  experienced: "challenge",
};

export const SUPPORT_LABEL: Record<SupportLevel, string> = {
  guided: "Guided",
  standard: "Standard",
  challenge: "Challenge",
};

// The assessment unlocks hints only after this many submissions.
export const ASSESSMENT_HINT_THRESHOLD = 2;

// Players who say they can already program can open any mission, including
// the assessment, instead of working through material they already know.
export function canSkipAhead(profile: Profile | null): boolean {
  return profile?.experience === "small-programs" || profile?.experience === "experienced";
}

export function isRestored(save: SaveData, missionId: string): boolean {
  return (save.completions[missionId]?.length ?? 0) > 0;
}

// A finished mission stays open even if a mission added before it later
// hasn't been played yet. The opening mission of every independent track is
// unlocked from day one so players can start on either language path or jump
// back and forth freely.
export function isUnlocked(missions: Mission[], save: SaveData, index: number, unlockAll = false): boolean {
  // Kept access opens that one mission. It says nothing about the ones after it.
  return Boolean(save.keptOpen?.includes(missions[index]?.id)) || followsUnlocked(missions, save, index, unlockAll);
}

function followsUnlocked(missions: Mission[], save: SaveData, index: number, unlockAll: boolean): boolean {
  if (unlockAll || index <= 0 || canSkipAhead(save.profile)) return true;
  const mission = missions[index];
  const previousMission = missions[index - 1];
  if (trackOfRegion(mission.region) !== trackOfRegion(previousMission.region)) return true;
  const leavesMovedProject = mission.region !== previousMission.region && MOVED_SIDE_PROJECTS.includes(previousMission.region);
  if (isRestored(save, mission.id) || (isRestored(save, previousMission.id) && !leavesMovedProject)) return true;
  // An existing assessment draft keeps its original prerequisite.
  const checkpoints = INSERTED_CHECKPOINTS[mission.id];
  if (checkpoints && Object.hasOwn(save.drafts, mission.id)) {
    const first = index - checkpoints.length;
    if (first >= 0 && checkpoints.every((id, offset) => missions[first + offset].id === id)) {
      return followsUnlocked(missions, save, first, unlockAll);
    }
  }
  // A new test mission is required for new players, but must not block a
  // draft that was already reachable before the mission was inserted.
  const resumingDraft = previousMission.setup.trim() === "python-tests" && Object.hasOwn(save.drafts, mission.id);
  if (previousMission.inspection || resumingDraft) {
    return followsUnlocked(missions, save, index - 1, unlockAll);
  }
  const previous = previousMission.region;
  if (mission.region === previous || !regionMeta(previous).sideProject) return false;
  // An interleaved project shares the next region’s prerequisite. Inserting a
  // lab must never take an existing route away from returning players.
  const entry = missions.findIndex(m => m.region === previous);
  // Older saves may have finished a moved project before its new prerequisite.
  if (MOVED_SIDE_PROJECTS.includes(previous)) return isRestored(save, missions[entry - 1].id);
  return followsUnlocked(missions, save, entry, unlockAll);
}

export type SystemState = "online" | "underway" | "ready" | "locked";

export function systemProgress(missions: Mission[], system: System, save: SaveData, unlockAll = false) {
  const done = system.missions.filter((m) => isRestored(save, m.id)).length;
  const total = system.missions.length;
  const state: SystemState =
    done === total
      ? "online"
      : done > 0
        ? "underway"
        : isUnlocked(missions, save, missions.indexOf(system.missions[0]), unlockAll)
          ? "ready"
          : "locked";
  return { done, total, state };
}

// Where selecting a region takes you: its first open, unfinished mission, or
// its first mission once everything is done. Null while the region is locked.
export function regionEntry(missions: Mission[], region: string, save: SaveData, unlockAll = false): Mission | null {
  const inRegion = missions.filter((m) => m.region === region);
  const open = (m: Mission) => isUnlocked(missions, save, missions.indexOf(m), unlockAll);
  if (inRegion.length === 0 || !open(inRegion[0])) return null;
  return inRegion.find((m) => !isRestored(save, m.id) && open(m)) ?? inRegion[0];
}

// Where selecting a track takes you: its first open, unfinished mission, or
// its first mission once the entire track is restored.
export function trackEntry(missions: Mission[], track: TrackId, save: SaveData, unlockAll = false): Mission | null {
  const inTrack = missions.filter((m) => trackOfRegion(m.region) === track);
  if (inTrack.length === 0) return null;
  const open = (m: Mission) => isUnlocked(missions, save, missions.indexOf(m), unlockAll);
  return inTrack.find((m) => !isRestored(save, m.id) && open(m)) ?? inTrack[0];
}

export function resumeTrack(missions: Mission[], track: TrackId, save: SaveData, unlockAll = false): Mission | null {
  for (const id of [save.currentMission, save.lastMissionByTrack?.[track]]) {
    if (!id) continue;
    const index = missions.findIndex((mission) => mission.id === id);
    if (index >= 0 && trackOfRegion(missions[index].region) === track && isUnlocked(missions, save, index, unlockAll)) {
      return missions[index];
    }
  }
  return trackEntry(missions, track, save, unlockAll);
}

// Where selecting a system takes you: its first open, unfinished mission, or
// its first mission once everything is done.
export function entryMission(missions: Mission[], system: System, save: SaveData, unlockAll = false): Mission {
  return (
    system.missions.find((m) => !isRestored(save, m.id) && isUnlocked(missions, save, missions.indexOf(m), unlockAll)) ??
    system.missions[0]
  );
}

// Support fades per skill. Onboarding sets the starting level; after that,
// a clean solve hands the next mission for that skill less scaffolding, and a
// struggle hands it more. Players can still fix one level for everything.

const SUPPORT_ORDER: SupportLevel[] = ["guided", "standard", "challenge"];
const lessSupport = (level: SupportLevel) => SUPPORT_ORDER[Math.min(SUPPORT_ORDER.indexOf(level) + 1, 2)];
export const moreSupport = (level: SupportLevel) => SUPPORT_ORDER[Math.max(SUPPORT_ORDER.indexOf(level) - 1, 0)];

// No hints, no viewed reference solution, and at most two submissions.
export const solvedCleanly = (c: Completion) => !c.solutionViewed && c.hintsUsed === 0 && c.submits <= 2;
// Two or more hints, four or more submissions, or viewing the reference solution before passing.
export const struggled = (c: Completion) => Boolean(c.solutionViewed) || c.hintsUsed >= 2 || c.submits >= 4;

// The failed submissions after which a mission offers a more complete start.
export const STUCK_SUBMITS = 3;

export interface SupportStep {
  missionId: string;
  to: SupportLevel;
  reason: "clean" | "struggle";
}

// Support is about how much code you're given to write, so only code
// missions move it: tracing a program cleanly says little about writing one.
// A task inside a mostly supplied program only speaks for the skill the task
// itself uses. A clean inspection doesn't fade support either, since spotting
// faults isn't writing the fix from less, but a struggle there still brings
// help back. Each mission fades support at most once: replaying a solved
// mission cleanly is not new evidence.
export function skillSupport(catalog: Mission[], save: SaveData, skill: SkillId, except?: string, missionTrack?: TrackId) {
  const firstCampaign = catalog.find((m) => !m.reviewSkill && m.skills.includes(skill));
  const track = missionTrack ?? (firstCampaign ? trackOfRegion(firstCampaign.region) : undefined);
  const history = catalog
    .filter((m) => m.id !== except && m.kind === "code" && creditedSkills(m).includes(skill))
    .flatMap((m) => (save.completions[m.id] ?? []).filter((c) => !c.viaAssessment).map((c) => ({ missionId: m.id, inspection: !!m.inspection, c })))
    .sort((a, b) => a.c.at.localeCompare(b.c.at));

  let level: SupportLevel = (track && save.profile?.trackSupport?.[track]) ?? save.profile?.support ?? "guided";
  let step: SupportStep | null = null;
  const faded = new Set<string>();
  for (const { missionId, inspection, c } of history) {
    const clean = solvedCleanly(c) && !inspection && !faded.has(missionId);
    const reason = clean ? "clean" : struggled(c) ? "struggle" : null;
    if (clean) faded.add(missionId);
    const next = reason === "clean" ? lessSupport(level) : reason === "struggle" ? moreSupport(level) : level;
    if (reason && next !== level) step = { missionId, to: next, reason };
    level = next;
  }
  return { level, step };
}

// The open field's release can be passed before its optional review. A review
// restored that way earns no XP; playing it later still does.
export function skippedWithoutXp(missions: Mission[], save: SaveData, target: Mission): Mission[] {
  if (!target.assessment || !target.projectCheckpoint) return [];
  return missions.filter(m => m.region === target.region && m.inspection && !isRestored(save, m.id));
}

export function inBlindRun(mission: Mission, save: SaveData): boolean {
  return save.blindRun?.missionIds.includes(mission.id) ?? false;
}

export function noHelpActive(mission: Mission, save: SaveData): boolean {
  return !mission.reviewSkill && (save.noHelp?.enabled === true || inBlindRun(mission, save));
}

export interface NoHelpStats { started: number; passed: number; clean: number }

export function noHelpStats(save: SaveData): NoHelpStats {
  const ids = new Set(Object.keys(save.noHelpStarted ?? {}));
  let passed = 0;
  let clean = 0;
  for (const [id, entries] of Object.entries(save.completions)) {
    const latest = entries.findLast(c => c.noHelp === true);
    if (!latest) continue;
    ids.add(id);
    passed++;
    if (solvedCleanly(latest)) clean++;
  }
  return { started: ids.size, passed, clean };
}

export function blindReplayMissions(missions: Mission[], region: string): Mission[] {
  return missions.filter(m => m.region === region && !m.reviewSkill && !SELF_ASSESSED.has(m.id) && (m.kind === "code" || m.kind === "predict"));
}

export function canStartBlindReplay(missions: Mission[], save: SaveData, region: string): boolean {
  if (save.blindRun) return false;
  const list = blindReplayMissions(missions, region);
  return list.length > 0 && list.every(m => isRestored(save, m.id));
}

export function blindPassed(save: SaveData, missionId: string): Completion | null {
  const run = save.blindRun;
  if (!run?.missionIds.includes(missionId)) return null;
  // Append-only history keeps runs distinct even when the device clock moves backwards.
  const offset = run.completionCounts?.[missionId];
  return save.completions[missionId]?.find((c, index) => c.blind === true &&
    (offset === undefined ? Date.parse(c.at) >= Date.parse(run.startedAt) : index >= offset)) ?? null;
}

export function blindProgress(save: SaveData): { done: number; total: number } {
  const ids = save.blindRun?.missionIds ?? [];
  return { done: ids.filter(id => blindPassed(save, id)).length, total: ids.length };
}

export function shownAsRestored(mission: Mission, save: SaveData): boolean {
  return isRestored(save, mission.id) && (!inBlindRun(mission, save) || !!blindPassed(save, mission.id));
}

export interface SupportChoice {
  level: SupportLevel;
  // Why this level: the mission type, a per-mission switch, the player's
  // fixed choice, or adaptation from their history.
  source: "assessment" | "maintenance" | "mission" | "fixed" | "adaptive" | "no-help";
  step: SupportStep | null;
}

export function supportChoice(mission: Mission, save: SaveData, catalog: Mission[]): SupportChoice {
  if (mission.assessment) return { level: "challenge", source: "assessment", step: null };
  if (mission.reviewSkill) return { level: "challenge", source: "maintenance", step: null };
  if (noHelpActive(mission, save)) return { level: "challenge", source: "no-help", step: null };
  const pinned = save.missionSupport[mission.id];
  if (pinned) return { level: pinned, source: "mission", step: null };
  const fixed = save.profile?.fixedSupport;
  if (fixed) return { level: fixed, source: "fixed", step: null };

  // The most supportive level among the mission's skills, so a mission is
  // never harder to start than its least-practiced part. Its own past
  // completions don't count, so the level doesn't change under a replay.
  let choice: SupportChoice | null = null;
  const missionTrack = mission.region ? trackOfRegion(mission.region) : undefined;
  for (const skill of mission.skills) {
    const { level, step } = skillSupport(catalog, save, skill, mission.id, missionTrack);
    if (!choice || SUPPORT_ORDER.indexOf(level) < SUPPORT_ORDER.indexOf(choice.level)) {
      choice = { level, source: "adaptive", step };
    }
  }
  return choice!;
}

// After several failed submissions, the level that would give this mission a
// more complete starting point, if there is one.
export function easierStart(mission: Mission, save: SaveData, choice: SupportChoice): SupportLevel | null {
  if (mission.kind !== "code" || mission.assessment || mission.reviewSkill || noHelpActive(mission, save) || isRestored(save, mission.id)) return null;
  if ((save.submits[mission.id] ?? 0) < STUCK_SUBMITS) return null;
  const level = moreSupport(choice.level);
  return mission.starters[level] !== mission.starters[choice.level] ? level : null;
}

// Available after exhausting every hint and several failed submissions so a
// genuinely stuck learner can inspect the reference solution (as practice).
export function canViewSolution(mission: Mission, save: SaveData): boolean {
  if (mission.kind !== "code" || mission.assessment || mission.reviewSkill || noHelpActive(mission, save) || isRestored(save, mission.id)) return false;
  if (!mission.solution.trim()) return false;
  const submits = save.submits[mission.id] ?? 0;
  const revealed = save.hintsRevealed[mission.id] ?? 0;
  return submits >= STUCK_SUBMITS && revealed >= mission.hints.length;
}

export function starterChangesAtLevel(mission: Mission, level: SupportLevel, prevLevel: SupportLevel): boolean {
  return mission.starters[level] !== mission.starters[prevLevel];
}

export function supportFor(mission: Mission, save: SaveData, catalog: Mission[]): SupportLevel {
  return supportChoice(mission, save, catalog).level;
}

export function codeFor(mission: Mission, save: SaveData, catalog: Mission[]): string {
  return save.drafts[mission.id] ?? mission.starters[supportFor(mission, save, catalog)];
}

// The briefing always opens on Objective. This rule adds a Read lesson
// shortcut there. The Lesson or Reference tab is available at every level.
export function lessonStartsOpen(mission: Mission, save: SaveData, support: SupportLevel): boolean {
  if (mission.assessment || noHelpActive(mission, save)) return false;
  return support === "guided" || (support === "standard" && !isRestored(save, mission.id));
}

export function hintsUnlocked(mission: Mission, save: SaveData): boolean {
  return (!mission.assessment && !noHelpActive(mission, save)) || (save.submits[mission.id] ?? 0) >= ASSESSMENT_HINT_THRESHOLD;
}

// The next mission worth playing after `from` within the same track: the first
// unlocked one that isn't restored yet, wrapping around to earlier gaps in that
// track.
export function nextMission(missions: Mission[], save: SaveData, from: number, unlockAll = false): Mission | null {
  if (missions.length === 0) return null;
  if (from < 0 || from >= missions.length) {
    for (let i = 0; i < missions.length; i++) {
      if (!isRestored(save, missions[i].id) && isUnlocked(missions, save, i, unlockAll)) return missions[i];
    }
    return null;
  }
  const track = trackOfRegion(missions[from].region);
  const indices: number[] = [];
  for (let i = 0; i < missions.length; i++) {
    if (trackOfRegion(missions[i].region) === track) indices.push(i);
  }
  const pos = indices.indexOf(from);
  for (let step = 1; step <= indices.length; step++) {
    const idx = indices[(pos + step) % indices.length];
    if (!isRestored(save, missions[idx].id) && isUnlocked(missions, save, idx, unlockAll)) return missions[idx];
  }
  return null;
}

export function campaignContinuation(
  missions: Mission[], save: SaveData, current: Mission, unlockAll = false,
): Mission | null {
  const ids = save.blindRun?.missionIds;
  if (ids?.includes(current.id)) {
    const pos = ids.indexOf(current.id);
    const next = [...ids.slice(pos + 1), ...ids.slice(0, pos)].find(id => !blindPassed(save, id));
    return missions.find(m => m.id === next) ?? null;
  }
  const from = current.reviewSkill
    ? missions.findIndex((m) => m.id === current.prerequisite)
    : missions.indexOf(current);
  if (from < 0) return nextMission(missions, save, -1, unlockAll);
  if (followsRoute(save.profile) && (!current.reviewSkill || isOnRoute(missions[from].region))) {
    const next = routeNext(missions, save, missions[from], unlockAll);
    if (next) return next;
  }
  const track = trackOfRegion(missions[from].region);
  const anchor = current.reviewSkill ? missions.findLastIndex((m) => trackOfRegion(m.region) === track) : from;
  return nextMission(missions, save, anchor, unlockAll) ?? nextMission(missions, save, -1, unlockAll);
}

// The evidence ladder, weakest first. Recognized: predicted what a program
// prints. Practiced: wrote or fixed code with help, at Guided support, or
// inspected a change for faults. Demonstrated: implemented it independently,
// or solved a terminal mission unaided. Retained: passed a spaced review.
export type Evidence = "retained" | "demonstrated" | "practiced" | "recognized" | "untried";
export const EVIDENCE_ORDER: readonly Evidence[] = ["untried", "recognized", "practiced", "demonstrated", "retained"];
export const EVIDENCE_LABEL: Record<Evidence, string> = {
  retained: "Retained",
  demonstrated: "Demonstrated",
  practiced: "Practiced",
  recognized: "Recognized",
  untried: "Not yet",
};

// A few missions hand over a working program and ask for one small piece of
// it. Their front matter lists every skill the program shows, but the player
// only writes the part named here, so only that part earns evidence or moves
// support. Missions not listed credit all of their skills.
export const SUPPLIED_TASK_SKILLS: Readonly<Record<string, readonly SkillId[]>> = {
  // The broker, routing and auth are supplied; the task is three COUNT queries.
  "build-your-outpost": ["sql"],
  // The paint helpers are supplied; the task orders three calls in draw().
  "skiff-render": ["python-game"],
};

// The player describes work on their own machine. Outpost can't see it, so it
// earns no skill evidence and there's nothing to replay without help.
export const SELF_ASSESSED: ReadonlySet<string> = new Set(["plan-your-own-run", "judge-your-own-run"]);

export function creditedSkills(mission: Pick<Mission, "id" | "skills">): readonly SkillId[] {
  if (SELF_ASSESSED.has(mission.id)) return [];
  return SUPPLIED_TASK_SKILLS[mission.id] ?? mission.skills;
}

// Skills that are themselves about predicting output, so an unaided
// prediction demonstrates them rather than only recognizing them.
export const PREDICTION_SKILLS: readonly SkillId[] = ["reading-code"];

// Writing code or working a terminal can show any skill independently. A
// prediction can only show a skill that is about predicting.
export function canDemonstrate(mission: Pick<Mission, "kind" | "inspection">, skill?: SkillId): boolean {
  if (mission.kind === "predict") return skill !== undefined && PREDICTION_SKILLS.includes(skill);
  return mission.kind === "terminal" || (mission.kind === "code" && !mission.inspection);
}

// What one completion shows about one skill, or null when it shows nothing:
// restored by an assessment, or a skill the player didn't work on.
export function completionEvidence(
  completion: Completion,
  mission: Pick<Mission, "id" | "kind" | "skills" | "inspection">,
  skill: SkillId,
): "recognized" | "practiced" | "demonstrated" | null {
  if (completion.viaAssessment || !creditedSkills(mission).includes(skill)) return null;
  if (mission.kind === "predict") {
    // A program to read is the same at every support level, like a terminal.
    const unaided = !completion.solutionViewed && completion.hintsUsed === 0;
    return canDemonstrate(mission, skill) && unaided ? "demonstrated" : "recognized";
  }
  return canDemonstrate(mission, skill) && isIndependent(completion, mission) ? "demonstrated" : "practiced";
}

// The test the maintenance baseline and the Skills page share.
export function demonstratesSkill(
  completion: Completion,
  mission: Pick<Mission, "id" | "kind" | "skills" | "inspection">,
  skill: SkillId,
): boolean {
  return completionEvidence(completion, mission, skill) === "demonstrated";
}

// Independent means the player solved it without step-by-step code, hints, or opening the reference solution.
// Terminal missions start from the same empty shell at every level, so Guided
// support gives no extra code there. Passing the mission lets old saves count too.
export function isIndependent(completion: Completion, mission?: Pick<Mission, "kind">): boolean {
  return (
    !completion.viaAssessment &&
    !completion.solutionViewed &&
    (completion.support !== "guided" || mission?.kind === "terminal") &&
    completion.hintsUsed === 0 &&
    (!completion.maintenance || completion.submits <= 2)
  );
}

export interface SkillReport {
  id: SkillId;
  name: string;
  summary: string;
  evidence: Evidence;
  missions: Mission[];
}

export function skillReport(missions: Mission[], save: Pick<SaveData, "completions" | "reviews">): SkillReport[] {
  return (Object.keys(SKILLS) as SkillId[]).map((id) => {
    const related = missions.filter((m) => m.skills.includes(id));
    let evidence: Evidence = save.reviews[id]?.retainedAt ? "retained" : "untried";
    for (const m of related) {
      for (const c of save.completions[m.id] ?? []) {
        const shown = completionEvidence(c, m, id);
        if (shown && EVIDENCE_ORDER.indexOf(shown) > EVIDENCE_ORDER.indexOf(evidence)) evidence = shown;
      }
    }
    return { id, ...SKILLS[id], evidence, missions: related };
  });
}
