import { ADDED_TO_FINISHED_ACTS, CATALOG_VERSION, INSERTED_CHECKPOINTS, OPENED_BEFORE_CATALOG_2, RESUMED_BEFORE_CATALOG_2 } from "../content/route";
import { blindPassed, isRestored, solvedCleanly } from "./rules";
import { isExplainRecord, type ExplainRecord } from "./explain";
import { changeLocker, type LockerAction } from "./locker";
import { isAvatarId, type AvatarId } from "../content/avatars";
import { titleForCommendation } from "../content/commendations";
import { isConfidence } from "./confidence";
import { finishReview, type ReviewState } from "./maintenance";
import {
  activateDiagnosticScan,
  applyCampaignSubmitRpg,
  applyReviewSubmitRpg,
  buyDepotItem,
  claimDailyOrder,
  emptyRpgState,
  openSupplyCrate,
  validateRpgState,
  type DepotItemId,
  type OrderId,
  type RpgState,
  type RpgSubmitContext,
} from "./rpg";
import { TRACKS, type TrackId } from "../content/regions";
import type { SkillId } from "../content/skills";
import type { SupportLevel } from "../content/parse";

export type Experience = "new" | "tutorials" | "small-programs" | "experienced";
export type Background = TrackId | "other-language" | "terminal" | "git";
export type Confidence = "unsure" | "likely" | "certain";

export interface ConfidenceRecord {
  missionId: string;
  confidence: Confidence;
  passed: boolean;
  at: string;
}

export interface Profile {
  experience: Experience;
  background: Background[];
  // The starting level from onboarding; adaptive support fades from here.
  support: SupportLevel;
  // Optional per-track starting support so experienced learners in one language
  // still get open lessons in tracks they haven't used yet.
  trackSupport?: Partial<Record<TrackId, SupportLevel>>;
  // Set when the player fixes one level for every mission instead.
  fixedSupport?: SupportLevel;
  route?: "job-ready" | "off";
}

export interface Completion {
  support: SupportLevel;
  hintsUsed: number;
  submits: number;
  at: string;
  // Restored as a side effect of passing the assessment, not played directly.
  viaAssessment: boolean;
  maintenance?: boolean;
  solutionViewed?: boolean;
  noHelp?: true;
  blind?: true;
  seconds?: number;
}

export interface NoHelpSettings { enabled: boolean; timer: boolean }
export interface BlindStash {
  drafts: Record<string, string>;
  hintsRevealed: Record<string, number>;
  submits: Record<string, number>;
  missionSupport: Record<string, SupportLevel>;
  solutionsViewed: Record<string, boolean>;
  verdicts: Record<string, number[]>;
}
export interface BlindRun {
  region: string;
  startedAt: string;
  missionIds: string[];
  stash: BlindStash;
  completionCounts?: Record<string, number>;
}
export interface BlindRunSummary { region: string; startedAt: string; endedAt: string; total: number; passed: number; clean: number }

export interface FieldNote {
  pinned: boolean;
  text: string;
}

export interface SaveData {
  notebook?: Record<string, FieldNote>;
  explanations?: Record<string, ExplainRecord>;
  // Replaying keeps the old answer but hides its clues until another pass.
  explanationReplays?: string[];
  version: 1;
  // Which arrangement of missions this save has seen. Missing on saves from
  // before missions were inserted between ones a learner could already open.
  catalog?: number;
  // Missions an older arrangement had already opened for this learner.
  keptOpen?: string[];
  // The route choice, held while the player redoes setup.
  routeChoice?: Profile["route"];
  profile: Profile | null;
  currentMission: string | null;
  lastMissionByTrack?: Partial<Record<TrackId, string>>;
  drafts: Record<string, string>;
  projectSubmissions?: Record<string, { code: string; at: string }>;
  hintsRevealed: Record<string, number>;
  submits: Record<string, number>;
  verdicts?: Record<string, number[]>;
  completions: Record<string, Completion[]>;
  reviews: Partial<Record<SkillId, ReviewState>>;
  // Missions the player switched to a different support level while stuck.
  missionSupport: Record<string, SupportLevel>;
  // Missions where the learner opened the reference solution after getting stuck.
  solutionsViewed?: Record<string, boolean>;
  // Optional pre-submit confidence judgments recorded for self-calibration.
  confidenceLog: ConfidenceRecord[];
  // Optional Boot.dev-style RPG progression state (version stays 1 for backward compatibility).
  rpg?: RpgState;
  noHelp?: NoHelpSettings;
  noHelpStarted?: Record<string, string>;
  // Attempts already in progress, with help, when no-help was switched on.
  // Their passes do not count as no-help until the player starts over.
  helpedAttempts?: string[];
  blindRun?: BlindRun;
  blindHistory?: BlindRunSummary[];
}

export type Action =
  | LockerAction
  | { type: "explain"; missionId: string; record: ExplainRecord }
  | { type: "review-start"; skill: SkillId; missionId: string; state: ReviewState; now?: string }
  | { type: "review-submitted"; skill: SkillId; missionId: string; round: number; passed: boolean; confidence?: Confidence; now?: string; rpgContext?: RpgSubmitContext }
  | { type: "start"; profile: Profile; missionId: string }
  | { type: "set-support"; support: SupportLevel | "adaptive" }
  | { type: "set-route"; route: "job-ready" | "off" }
  | { type: "set-no-help"; enabled: boolean; timer: boolean }
  | { type: "pin-support"; missionId: string; support: SupportLevel }
  | { type: "view-solution"; missionId: string }
  | { type: "open"; missionId: string }
  | { type: "remember-mission"; track: TrackId; missionId: string }
  | { type: "field-note"; missionId: string; note: FieldNote }
  | { type: "edit"; missionId: string; code: string }
  | { type: "reset-code"; missionId: string }
  | { type: "reveal-hint"; missionId: string }
  | { type: "verdict"; missionId: string; flagged: number[]; correct: boolean }
  | { type: "submitted"; missionId: string; projectCode?: string; passed: boolean; support: SupportLevel; alsoRestores: string[]; unrewarded?: string[]; confidence?: Confidence; solutionViewed?: boolean; noHelp?: boolean; seconds?: number; now?: string; rpgContext?: RpgSubmitContext }
  | { type: "blind-start"; region: string; missionIds: string[]; now?: string }
  | { type: "blind-end"; now?: string }
  | { type: "replay"; missionId: string; hideExplanation?: boolean }
  | { type: "change-profile" }
  | { type: "load"; save: SaveData }
  | { type: "erase" }
  | { type: "rpg-weekly-goal"; days: number }
  | { type: "dismiss-legacy-credit" }
  | { type: "rpg-hydrate"; rpg: RpgState }
  | { type: "rpg-set-identity"; callsign: string; avatarId: AvatarId; activeTitle: string | null }
  | { type: "rpg-open-crate"; crateId: string; roll?: [number, number] }
  | { type: "rpg-buy-item"; item: DepotItemId }
  | { type: "rpg-activate-scan"; missionId: string }
  | { type: "rpg-claim-order"; orderId: OrderId; now?: string; dueMaintenanceCount?: number };

export function emptySave(): SaveData {
  return {
    version: 1,
    catalog: CATALOG_VERSION,
    profile: null,
    currentMission: null,
    drafts: {},
    hintsRevealed: {},
    submits: {},
    completions: {},
    reviews: {},
    missionSupport: {},
    solutionsViewed: {},
    confidenceLog: [],
  };
}

function withRouteChoice({ routeChoice, ...save }: SaveData, profile: Profile, missionId: string): SaveData {
  return { ...save, profile: routeChoice && !profile.route ? { ...profile, route: routeChoice } : profile, currentMission: missionId };
}

function withoutHelped(save: SaveData, missionId: string): SaveData {
  if (!save.helpedAttempts?.includes(missionId)) return save;
  const helpedAttempts = save.helpedAttempts.filter(id => id !== missionId);
  const { helpedAttempts: _, ...rest } = save;
  return helpedAttempts.length ? { ...rest, helpedAttempts } : rest;
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  const copy = { ...record };
  delete copy[key];
  return copy;
}

// Clear only the replay missions, then restore their original values on exit.
function replayWork(save: Partial<BlindStash>, ids: string[], stash?: BlindStash): BlindStash {
  function replace<T>(record: Record<string, T> | undefined, original?: Record<string, T>) {
    const copy = { ...record };
    for (const id of ids) delete copy[id];
    return original ? { ...copy, ...original } : copy;
  }
  return {
    drafts: replace(save.drafts, stash?.drafts),
    hintsRevealed: replace(save.hintsRevealed, stash?.hintsRevealed),
    submits: replace(save.submits, stash?.submits),
    missionSupport: replace(save.missionSupport, stash?.missionSupport),
    solutionsViewed: replace(save.solutionsViewed, stash?.solutionsViewed),
    verdicts: replace(save.verdicts, stash?.verdicts),
  };
}

export function reducer(save: SaveData, action: Action): SaveData {
  switch (action.type) {
    case "explain":
      return { ...save, explanations: { ...(save.explanations ?? {}), [action.missionId]: action.record } };
    case "review-start": {
      const state = save.reviews[action.skill] ?? action.state;
      if (Date.parse(state.dueAt) > Date.parse(action.now ?? new Date().toISOString())) return save;
      if (state.active) return { ...save, currentMission: state.missionId };
      return {
        ...save, currentMission: action.missionId,
        reviews: { ...save.reviews, [action.skill]: { ...state, active: true, missionId: action.missionId } },
        drafts: without(save.drafts, action.missionId),
        hintsRevealed: without(save.hintsRevealed, action.missionId),
        submits: without(save.submits, action.missionId),
      };
    }
    case "review-submitted": {
      const state = save.reviews[action.skill];
      if (!state?.active || state.missionId !== action.missionId || state.round !== action.round) return save;
      const at = action.now ?? new Date().toISOString();
      const submits = (save.submits[action.missionId] ?? 0) + 1;
      const confidenceLog = action.confidence
        ? [...save.confidenceLog, { missionId: action.missionId, confidence: action.confidence, passed: action.passed, at }]
        : save.confidenceLog;
      const hintsUsed = save.hintsRevealed[action.missionId] ?? 0;
      const clean = hintsUsed === 0 && submits <= 2;
      const nextReviewState = action.passed ? finishReview(state, clean, at) : state;
      const hasRetained =
        Boolean(action.rpgContext?.hasRetainedSkill) ||
        (action.passed &&
          Object.values({ ...save.reviews, [action.skill]: nextReviewState }).some((r) => Boolean(r?.retainedAt)));
      const nextRpg = applyReviewSubmitRpg(save, {
        skill: action.skill,
        missionId: action.missionId,
        round: action.round,
        passed: action.passed,
        now: at,
        context: action.rpgContext ? { ...action.rpgContext, hasRetainedSkill: hasRetained } : undefined,
      });
      const next = { ...save, submits: { ...save.submits, [action.missionId]: submits }, confidenceLog, rpg: nextRpg };
      if (!action.passed) return next;
      const completion: Completion = { at, hintsUsed, submits, support: "challenge", viaAssessment: false, maintenance: true };
      return {
        ...next,
        completions: { ...save.completions, [action.missionId]: [...(save.completions[action.missionId] ?? []), completion] },
        reviews: { ...save.reviews, [action.skill]: nextReviewState },
      };
    }
    case "start":
      return withRouteChoice(save, { ...action.profile }, action.missionId);
    case "set-support": {
      if (!save.profile) return save;
      const fixedSupport = action.support === "adaptive" ? undefined : action.support;
      return { ...save, profile: { ...save.profile, fixedSupport } };
    }
    case "set-route":
      if (!save.profile) return save;
      return { ...save, profile: { ...save.profile, route: action.route } };
    case "set-no-help": {
      const next = { ...save, noHelp: { enabled: action.enabled, timer: action.timer } };
      if (!action.enabled || save.noHelp?.enabled) return next;
      const helped = new Set(save.helpedAttempts);
      for (const record of [save.drafts, save.hintsRevealed, save.missionSupport, save.solutionsViewed ?? {}]) {
        for (const [id, value] of Object.entries(record)) if (value) helped.add(id);
      }
      return helped.size ? { ...next, helpedAttempts: [...helped] } : next;
    }
    case "pin-support":
      // Dropping the draft loads the new level's starter. The editor keeps
      // the replaced code in its undo history.
      return {
        ...save,
        missionSupport: { ...save.missionSupport, [action.missionId]: action.support },
        drafts: without(save.drafts, action.missionId),
      };
    case "view-solution":
      return {
        ...save,
        solutionsViewed: { ...(save.solutionsViewed ?? {}), [action.missionId]: true },
      };
    case "remember-mission":
      if (save.lastMissionByTrack?.[action.track] === action.missionId) return save;
      return { ...save, lastMissionByTrack: { ...save.lastMissionByTrack, [action.track]: action.missionId } };
    case "open":
      return { ...save, currentMission: action.missionId };
    case "field-note": {
      const notebook = save.notebook ?? {};
      return {
        ...save,
        notebook: action.note.pinned || action.note.text.length > 0
          ? { ...notebook, [action.missionId]: action.note }
          : without(notebook, action.missionId),
      };
    }
    case "edit":
      return { ...save, drafts: { ...save.drafts, [action.missionId]: action.code } };
    case "reset-code": {
      const next = { ...save, drafts: without(save.drafts, action.missionId) };
      // Starting over clears the help taint unless hints or the solution were seen.
      return save.hintsRevealed[action.missionId] || save.solutionsViewed?.[action.missionId]
        ? next : withoutHelped(next, action.missionId);
    }
    case "reveal-hint": {
      const revealed = (save.hintsRevealed[action.missionId] ?? 0) + 1;
      return { ...save, hintsRevealed: { ...save.hintsRevealed, [action.missionId]: revealed } };
    }
    case "verdict": {
      if (!action.correct) return { ...save, submits: { ...save.submits, [action.missionId]: (save.submits[action.missionId] ?? 0) + 1 } };
      return { ...save, verdicts: { ...(save.verdicts ?? {}), [action.missionId]: action.flagged } };
    }
    case "submitted": {
      const { missionId, passed, support, alsoRestores, confidence, solutionViewed } = action;
      const at = action.now ?? new Date().toISOString();
      const submits = (save.submits[missionId] ?? 0) + 1;
      const noHelp = action.noHelp &&
        (save.blindRun?.missionIds.includes(missionId) || !save.helpedAttempts?.includes(missionId));
      const confidenceLog = confidence
        ? [...save.confidenceLog, { missionId, confidence, passed, at }]
        : save.confidenceLog;
      const nextRpg = applyCampaignSubmitRpg(save, {
        missionId,
        passed,
        support,
        noHelp,
        alsoRestores,
        unrewarded: action.unrewarded,
        solutionViewed,
        now: at,
        context: action.rpgContext,
      });
      let next: SaveData = { ...save, submits: { ...save.submits, [missionId]: submits }, confidenceLog, rpg: nextRpg };
      if (noHelp && !save.noHelpStarted?.[missionId]) {
        next.noHelpStarted = { ...save.noHelpStarted, [missionId]: at };
      }
      if (!passed) return next;
      next = withoutHelped(next, missionId);

      if (save.explanationReplays?.includes(missionId)) {
        next.explanationReplays = save.explanationReplays.filter(id => id !== missionId);
      }
      const hintsUsed = save.hintsRevealed[missionId] ?? 0;
      const usedSolution = Boolean(solutionViewed || save.solutionsViewed?.[missionId]);
      const completions = { ...save.completions };
      const completion: Completion = {
        support,
        hintsUsed,
        submits,
        at,
        viaAssessment: false,
        ...(usedSolution ? { solutionViewed: true } : {}),
      };
      if (noHelp) {
        completion.noHelp = true;
        if (action.seconds !== undefined && Number.isFinite(action.seconds) && action.seconds >= 0) completion.seconds = action.seconds;
        if (save.blindRun?.missionIds.includes(missionId)) completion.blind = true;
      }
      completions[missionId] = [...(completions[missionId] ?? []), completion];
      for (const id of alsoRestores) {
        if (!completions[id]?.length) completions[id] = [{ support, hintsUsed: 0, submits: 0, at, viaAssessment: true }];
      }
      if (action.rpgContext?.isAssessment && action.rpgContext.missionKind === "code" && action.projectCode !== undefined) {
        if (save.blindRun?.missionIds.includes(missionId)) return { ...next, completions };
        return {
          ...next, completions,
          projectSubmissions: { ...save.projectSubmissions, [missionId]: { code: action.projectCode, at } },
        };
      }
      return { ...next, completions };
    }
    case "blind-start": {
      const { region, missionIds } = action;
      if (save.blindRun || !missionIds.length || new Set(missionIds).size !== missionIds.length ||
          missionIds.some(id => !isRestored(save, id))) return save;
      const stash = replayStash(save, missionIds);
      const completionCounts = Object.fromEntries(missionIds.map(id => [id, save.completions[id].length]));
      const blindRun = { region, startedAt: action.now ?? new Date().toISOString(), missionIds, stash, completionCounts };
      return { ...save, ...replayWork(save, missionIds), blindRun, currentMission: missionIds[0] };
    }
    case "blind-end": {
      const { blindRun, ...rest } = save;
      if (!blindRun) return save;
      const { region, startedAt, missionIds, stash } = blindRun;
      const passes = missionIds.map(id => blindPassed(save, id)).filter(c => c !== null);
      const summary: BlindRunSummary = {
        region, startedAt, endedAt: action.now ?? new Date().toISOString(), total: missionIds.length,
        passed: passes.length, clean: passes.filter(solvedCleanly).length,
      };
      return { ...rest, ...replayWork(save, missionIds, stash), blindHistory: [...(save.blindHistory ?? []), summary] };
    }
    case "replay":
      return {
        ...withoutHelped(save, action.missionId),
        ...(action.hideExplanation && !save.explanationReplays?.includes(action.missionId)
          ? { explanationReplays: [...(save.explanationReplays ?? []), action.missionId] }
          : {}),
        drafts: without(save.drafts, action.missionId),
        hintsRevealed: without(save.hintsRevealed, action.missionId),
        submits: without(save.submits, action.missionId),
        verdicts: without(save.verdicts ?? {}, action.missionId),
        missionSupport: without(save.missionSupport, action.missionId),
        solutionsViewed: without(save.solutionsViewed ?? {}, action.missionId),
        ...(save.rpg && save.rpg.scanActiveFor === action.missionId
          ? { rpg: { ...save.rpg, scanActiveFor: null } }
          : {}),
      };
    case "change-profile":
      return { ...save, profile: null, ...(save.profile?.route ? { routeChoice: save.profile.route } : {}) };
    case "load":
      return action.save;
    case "erase":
      return emptySave();
    case "rpg-weekly-goal":
      if (!Number.isInteger(action.days) || action.days < 0 || action.days > 7) return save;
      return { ...save, rpg: { ...(save.rpg ?? emptyRpgState()), weeklyGoal: action.days } };
    case "dismiss-legacy-credit": {
      const credit = save.rpg?.legacyCredit;
      if (!save.rpg || !credit || credit.dismissed) return save;
      return { ...save, rpg: { ...save.rpg, legacyCredit: { ...credit, dismissed: true } } };
    }
    case "rpg-hydrate":
      if (save.rpg?.retroHydrated) return save;
      return { ...save, rpg: action.rpg };
    case "rpg-set-identity": {
      const base = save.rpg ?? emptyRpgState(false);
      const callsign = action.callsign.trim().slice(0, 24) || "ENG-07";
      const avatarId = isAvatarId(action.avatarId) ? action.avatarId : base.avatarId;
      const activeTitle =
        action.activeTitle && base.badges[action.activeTitle] && titleForCommendation(action.activeTitle) !== null
          ? action.activeTitle
          : null;
      return { ...save, rpg: { ...base, callsign, avatarId, activeTitle } };
    }
    case "rpg-open-crate": {
      const base = save.rpg ?? emptyRpgState(false);
      const res = openSupplyCrate(base, action.crateId, undefined, action.roll);
      return res ? { ...save, rpg: res.nextRpg } : save;
    }
    case "equip-tool":
    case "equip-finish":
    case "buy-finish": {
      if (!save.rpg) return save;
      const rpg = changeLocker(save.rpg, action);
      return rpg === save.rpg ? save : { ...save, rpg };
    }
    case "rpg-buy-item": {
      const base = save.rpg ?? emptyRpgState(false);
      const nextRpg = buyDepotItem(base, action.item);
      return nextRpg ? { ...save, rpg: nextRpg } : save;
    }
    case "rpg-activate-scan": {
      const base = save.rpg ?? emptyRpgState(false);
      const nextRpg = activateDiagnosticScan(base, action.missionId);
      return nextRpg ? { ...save, rpg: nextRpg } : save;
    }
    case "rpg-claim-order": {
      const base = save.rpg ?? emptyRpgState(false);
      const nextRpg = claimDailyOrder(
        base,
        action.orderId,
        action.now ?? new Date().toISOString(),
        action.dueMaintenanceCount ?? 0,
      );
      return nextRpg ? { ...save, rpg: nextRpg } : save;
    }
  }
}

const STORAGE_KEY = "outpost.save";

// Runs once for a save from an older catalog, then the answer is stored.
function keepOlderAccess(data: Partial<SaveData>) {
  const stored = Array.isArray(data.keptOpen) ? data.keptOpen : [];
  const kept = new Set(stored.filter(id => typeof id === "string" &&
    (Object.hasOwn(OPENED_BEFORE_CATALOG_2, id) || Object.hasOwn(RESUMED_BEFORE_CATALOG_2, id))));
  if (!Number.isInteger(data.catalog) || data.catalog! < CATALOG_VERSION) {
    const finishedAny = (openers: readonly string[]) => openers.some(id => data.completions?.[id]?.length);
    for (const [id, openers] of Object.entries(OPENED_BEFORE_CATALOG_2)) if (finishedAny(openers)) kept.add(id);
    for (const [id, openers] of Object.entries(RESUMED_BEFORE_CATALOG_2)) {
      if (Object.hasOwn(data.drafts ?? {}, id) && finishedAny(openers)) kept.add(id);
    }
    data.catalog = CATALOG_VERSION;
  }
  if (kept.size) data.keptOpen = [...kept];
  else delete data.keptOpen;
}

export function parseSave(raw: string): SaveData | null {
  try {
    const data = JSON.parse(raw) as Partial<SaveData> | null;
    if (!data || data.version !== 1) return null;
    for (const key of ["drafts", "hintsRevealed", "submits", "completions"] as const) {
      if (typeof data[key] !== "object" || data[key] === null || Array.isArray(data[key])) return null;
    }
    if (Object.values(data.drafts ?? {}).some((draft) => typeof draft !== "string")) return null;
    for (const entries of Object.values(data.completions ?? {})) {
      if (!Array.isArray(entries) || entries.some((entry) => !entry || typeof entry.at !== "string" || !Number.isFinite(Date.parse(entry.at)))) return null;
    }
    if (data.missionSupport !== undefined && (typeof data.missionSupport !== "object" || data.missionSupport === null || Array.isArray(data.missionSupport))) {
      return null;
    }
    if (data.lastMissionByTrack !== undefined) {
      const positions = data.lastMissionByTrack;
      if (!positions || typeof positions !== "object" || Array.isArray(positions) ||
          Object.values(positions).some((id) => typeof id !== "string")) return null;
    }
    if (data.explanationReplays !== undefined && (!Array.isArray(data.explanationReplays) ||
        data.explanationReplays.some(id => typeof id !== "string"))) return null;
    if (data.explanations !== undefined) {
      if (!data.explanations || typeof data.explanations !== "object" || Array.isArray(data.explanations) ||
          Object.values(data.explanations).some((record) => !isExplainRecord(record))) return null;
    }
    if (data.notebook !== undefined) {
      if (!data.notebook || typeof data.notebook !== "object" || Array.isArray(data.notebook)) return null;
      for (const note of Object.values(data.notebook)) {
        if (!note || typeof note.text !== "string" || typeof note.pinned !== "boolean") return null;
      }
    }
    if (data.projectSubmissions !== undefined) {
      const submissions = data.projectSubmissions;
      if (!submissions || typeof submissions !== "object" || Array.isArray(submissions)) return null;
      for (const entry of Object.values(submissions)) {
        if (!entry || typeof entry.code !== "string" || typeof entry.at !== "string" || !Number.isFinite(Date.parse(entry.at))) return null;
      }
    }
    if (data.verdicts !== undefined) {
      const verdicts = data.verdicts;
      if (!verdicts || typeof verdicts !== "object" || Array.isArray(verdicts) ||
          Object.values(verdicts).some(value => !Array.isArray(value) || value.some(line => !Number.isInteger(line)))) {
        delete data.verdicts;
      }
    }
    if (data.solutionsViewed !== undefined) {
      if (typeof data.solutionsViewed !== "object" || data.solutionsViewed === null || Array.isArray(data.solutionsViewed)) {
        return null;
      }
      for (const value of Object.values(data.solutionsViewed)) {
        if (typeof value !== "boolean") return null;
      }
    }
    if (data.profile && data.profile.route !== "job-ready" && data.profile.route !== "off") {
      delete data.profile.route;
    }
    if (data.profile?.trackSupport !== undefined) {
      const ts = data.profile.trackSupport;
      if (!ts || typeof ts !== "object" || Array.isArray(ts)) return null;
      for (const [track, level] of Object.entries(ts)) {
        if (!TRACKS.some(t => t.id === track)) return null;
        if (level !== "guided" && level !== "standard" && level !== "challenge") return null;
      }
    }
    if (data.reviews !== undefined) {
      if (!data.reviews || typeof data.reviews !== "object" || Array.isArray(data.reviews)) return null;
      for (const state of Object.values(data.reviews)) {
        if (!state || !Number.isInteger(state.round) || state.round < 0 ||
            !Number.isInteger(state.step) || state.step < 0 || state.step > 3 ||
            typeof state.active !== "boolean" || typeof state.missionId !== "string" ||
            !Number.isFinite(Date.parse(state.dueAt)) ||
            (state.independentAt !== undefined && !Number.isFinite(Date.parse(state.independentAt))) ||
            (state.retainedAt !== undefined && !Number.isFinite(Date.parse(state.retainedAt)))) return null;
      }
    }
    if (data.confidenceLog !== undefined) {
      if (!Array.isArray(data.confidenceLog)) return null;
      for (const entry of data.confidenceLog) {
        if (
          !entry ||
          typeof entry !== "object" ||
          typeof entry.missionId !== "string" ||
          !isConfidence(entry.confidence) ||
          typeof entry.passed !== "boolean" ||
          !Number.isFinite(Date.parse(entry.at))
        ) {
          return null;
        }
      }
    }
    keepOlderAccess(data);
    if (data.routeChoice !== "job-ready" && data.routeChoice !== "off") delete data.routeChoice;
    // Keep prior assessment passes intact without awarding new skill evidence.
    for (const [assessment, checkpoints] of [...Object.entries(INSERTED_CHECKPOINTS), ...Object.entries(ADDED_TO_FINISHED_ACTS)]) {
      const pass = data.completions?.[assessment]?.[0];
      if (!pass || !data.completions) continue;
      for (const id of checkpoints ?? []) {
        if (!data.completions[id]?.length) {
          data.completions[id] = [{ support: pass.support, hintsUsed: 0, submits: 0, at: pass.at, viaAssessment: true }];
        }
      }
    }
    sanitizeNoHelp(data);
    if (data.rpg !== undefined) {
      const validRpg = validateRpgState(data.rpg);
      if (!validRpg) return null;
      return { ...emptySave(), ...data, rpg: validRpg } as SaveData;
    }
    return { ...emptySave(), ...data } as SaveData;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

const validDate = (value: unknown) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const validCount = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

// The stash may be the only copy of a draft. Validate each value separately.
function replayStash(source: Partial<BlindStash>, ids: string[]): BlindStash {
  function pick<T>(map: Record<string, T> | undefined, valid: (value: T) => boolean) {
    if (!isRecord(map)) return {};
    return Object.fromEntries(ids.filter(id => Object.hasOwn(map, id) && valid(map[id])).map(id => [id, map[id]]));
  }
  return {
    drafts: pick(source.drafts, value => typeof value === "string"),
    hintsRevealed: pick(source.hintsRevealed, validCount),
    submits: pick(source.submits, validCount),
    missionSupport: pick(source.missionSupport, level => level === "guided" || level === "standard" || level === "challenge"),
    solutionsViewed: pick(source.solutionsViewed, value => typeof value === "boolean"),
    verdicts: pick(source.verdicts, lines => Array.isArray(lines) && lines.every(Number.isInteger)),
  };
}

function sanitizeReplay(data: Partial<SaveData>) {
  const run = data.blindRun;
  if (!isRecord(run) || !isRecord(run.stash)) {
    delete data.blindRun;
    return;
  }
  const completed = (id: string) =>
    typeof id === "string" && Array.isArray(data.completions?.[id]) && data.completions[id].length > 0;
  const ids = Array.isArray(run.missionIds) ? run.missionIds.filter(completed) : [];
  const validIds = ids.length > 0 && new Set(ids).size === run.missionIds.length;
  const stash = replayStash(run.stash, validIds ? ids : Object.keys(data.completions ?? {}).filter(completed));
  // Runs saved before verdicts were stashed have no verdicts entry.
  const intact = validIds && Object.keys(stash).every(key =>
    isRecord(run.stash[key as keyof BlindStash]) || (key === "verdicts" && run.stash.verdicts === undefined));
  if (intact && typeof run.region === "string" && validDate(run.startedAt)) {
    run.stash = stash;
    const counts = run.completionCounts;
    if (!isRecord(counts) || ids.some(id => !validCount(counts[id]) || counts[id] < 1 ||
        counts[id] > data.completions![id].length)) delete run.completionCounts;
    return;
  }
  // A broken header cannot resume the run. Recover intact entries before dropping it.
  Object.assign(data, replayWork(data, intact ? ids : [], stash));
  delete data.blindRun;
}

function sanitizeNoHelp(data: Partial<SaveData>) {
  const settings = data.noHelp;
  if (!isRecord(settings) || typeof settings.enabled !== "boolean" || typeof settings.timer !== "boolean") delete data.noHelp;
  if (isRecord(data.noHelpStarted)) {
    const starts = Object.entries(data.noHelpStarted).filter(([, at]) => validDate(at));
    if (starts.length || !Object.keys(data.noHelpStarted).length) data.noHelpStarted = Object.fromEntries(starts);
    else delete data.noHelpStarted;
  } else delete data.noHelpStarted;
  if (Array.isArray(data.helpedAttempts)) {
    const helped = data.helpedAttempts.filter(id => typeof id === "string");
    if (helped.length) data.helpedAttempts = helped;
    else delete data.helpedAttempts;
  } else delete data.helpedAttempts;
  if (data.blindRun !== undefined) sanitizeReplay(data);
  if (Array.isArray(data.blindHistory)) {
    const history = data.blindHistory.filter(entry =>
      isRecord(entry) && typeof entry.region === "string" && validDate(entry.startedAt) && validDate(entry.endedAt) &&
      validCount(entry.total) && validCount(entry.passed) && validCount(entry.clean) &&
      entry.clean <= entry.passed && entry.passed <= entry.total
    );
    if (history.length || !data.blindHistory.length) data.blindHistory = history;
    else delete data.blindHistory;
  } else delete data.blindHistory;
}

export type SaveLoad =
  | { kind: "ready"; save: SaveData }
  | { kind: "unreadable"; raw: string }
  | { kind: "unavailable" };

export function loadSave(): SaveLoad {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { kind: "ready", save: emptySave() };
    const save = parseSave(raw);
    return save ? { kind: "ready", save } : { kind: "unreadable", raw };
  } catch {
    return { kind: "unavailable" };
  }
}

export function storeSave(save: SaveData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function downloadBackup(data: string, name = "outpost-progress") {
  downloadFile(data, `${name}-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
}

export function downloadFile(data: BlobPart, filename: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
