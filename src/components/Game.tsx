import { MenuIcon } from "./MenuIcon";
import "../workspace.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch } from "react";
import { allMissions, missions, regionOf, reviewMissions, systemOf, systemsIn } from "../content";
import { REGIONS, regionMeta, regionsInTrack, TRACKS, type TrackId } from "../content/regions";
import { SUPPORT_LEVELS, type Language, type SupportLevel } from "../content/parse";
import { comparePrediction } from "../game/predict";
import {
  codeFor,
  easierStart,
  isRestored,
  campaignContinuation,
  regionEntry,
  skillReport,
  SUPPORT_LABEL,
  supportChoice,
  supportFor,
  systemProgress,
  resumeTrack,
  noHelpActive,
  blindProgress,
  inBlindRun,
  skippedWithoutXp,
  shownAsRestored,
} from "../game/rules";
import { loadDebugMode, storeDebugMode } from "../game/debug";
import {
  diffRpgReward,
  hasUnreadRpgRewards,
  hydrateRpg,
  levelFromXp,
  openSupplyCrate,
  type CrateOpenResult,
  type DepotItemId,
  type OrderId,
  type RewardPanel,
  type RpgRewardSummary,
  type RpgState,
  type RpgSubmitContext,
} from "../game/rpg";
import { playRpgCue } from "../game/rpgAudio";
import { loadRpgPrefs, storeRpgPrefs, type RpgPrefs } from "../game/rpgPrefs";
import { clearBackupEvent, downloadProgress, recordBackupEvent } from "../game/saveProtection";
import { useSaveProtection } from "./useSaveProtection";
import { parseSave, type Action, type Confidence, type Profile, type SaveData } from "../game/save";
import { applyTheme, loadTheme, type ThemePreference } from "../game/theme";
import { avatarById } from "../content/avatars";
import { passedAll } from "../python/harness";
import { leaveCorrectCheck, scoreVerdict, verdictFeedback } from "../game/inspect";
import { PythonRunner, type RunnerStatus } from "../python/runner";
import { CRunner } from "../c/runner";
import { GoRunner } from "../go/runner";
import { JsRunner } from "../js/runner";
import { TsRunner } from "../ts/runner";
import { relay } from "../relay/session";
import { AtlasDialog } from "./AtlasDialog";
import { RouteMeter } from "./RouteMeter";
import { Bench, type RunMode, type RunRecord } from "./Bench";
import { nextFailedSubmits } from "./feedback";
import { NoHelpTimer } from "./NoHelpTimer";
import { ExplainIt } from "./ExplainIt";
import { Brief } from "./Brief";
import { ControlRoomTour, hasSeenTour } from "./ControlRoomTour";
import { finishStyle } from "./Locker";
import { TOOLS, lockerOf, toolPayout } from "../game/locker";
import { DepotDialog, type DepotSection } from "./DepotDialog";
import { DossierDialog } from "./DossierDialog";
import { Maintenance } from "./Maintenance";
import { Plant } from "./Plant";
import { MOD_KEY } from "./Results";
import { RpgToasts, type RpgToastItem } from "./RpgToasts";
import { SkillsDialog } from "./SkillsDialog";
import { streakStatus } from "../game/activity";
import { shiftAssignments } from "../game/shift";
import { maintenanceCalls } from "../game/maintenance";

// One interpreter per language for the whole session. Created lazily, outside
// React state, so StrictMode's double render doesn't start a second worker.
const runners = new Map<Language, PythonRunner | JsRunner | TsRunner | GoRunner | CRunner>();
function runnerFor(language: Language) {
  const key = language === "sql" ? "python" : language;
  const existing = runners.get(key);
  if (existing) return existing;
  const constructors = { python: PythonRunner, javascript: JsRunner, typescript: TsRunner, go: GoRunner, c: CRunner };
  const runner = new constructors[key]();
  runners.set(key, runner);
  return runner;
}

let runCount = 0;

type MobilePane = "brief" | "bench" | "plant";

interface Props {
  save: SaveData;
  profile: Profile;
  dispatch: Dispatch<Action>;
  localSaveAvailable?: boolean;
  initialDebugMode?: boolean;
  initialQuietHud?: boolean;
}

export function Game({ save, profile, dispatch, localSaveAvailable = true, initialDebugMode, initialQuietHud }: Props) {
  const [runnerStatus, setRunnerStatus] = useState<RunnerStatus>("loading");
  const [busy, setBusy] = useState<RunMode | null>(null);
  const [inspectionReplay, setInspectionReplay] = useState(0);
  const [restoreCount, setRestoreCount] = useState(0);
  const [lastRun, setLastRun] = useState<RunRecord | null>(null);
  const [energized, setEnergized] = useState<string | null>(null);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [depotSection, setDepotSection] = useState<DepotSection>("orders");
  const [depotOpen, setDepotOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [debugMode, setDebugMode] = useState<boolean>(() => initialDebugMode ?? loadDebugMode());
  const [rpgPrefs, setRpgPrefs] = useState<RpgPrefs>(() => {
    const loaded = loadRpgPrefs();
    return initialQuietHud === undefined ? loaded : { ...loaded, quietHud: initialQuietHud };
  });
  const [mobilePane, setMobilePane] = useState<MobilePane>("brief");
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [now, setNow] = useState(Date.now);
  const [lastLoot, setLastLoot] = useState<CrateOpenResult | null>(null);
  const [lastReward, setLastReward] = useState<{ missionId: string; reward: RpgRewardSummary } | null>(null);
  const [toasts, setToasts] = useState<RpgToastItem[]>([]);
  const prevSaveRef = useRef<SaveData>(save);
  const pendingSubmissionRef = useRef<string | null>(null);
  const toastCounterRef = useRef(0);
  const elapsedRef = useRef(0);
  const onTimerTick = useCallback((seconds: number) => { elapsedRef.current = seconds; }, []);

  const dialogOpen = atlasOpen || skillsOpen || dossierOpen || depotOpen;
  const returnFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (dialogOpen) {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else {
      returnFocus.current?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
  }, [dialogOpen]);

  const updateRpgPrefs = (patch: Partial<RpgPrefs>) => {
    setRpgPrefs((prev) => {
      const next = { ...prev, ...patch };
      storeRpgPrefs(next);
      return next;
    });
  };

  const toggleFocus = () => {
    setToasts([]);
    updateRpgPrefs({ quietHud: !rpgPrefs.quietHud });
  };

  const toggleDebugMode = (next: boolean) => {
    setDebugMode(next);
    storeDebugMode(next);
  };

  useEffect(() => {
    if (Object.keys(save.completions).length === 0 && !hasSeenTour()) {
      setTourOpen(true);
    }
    // Only auto-start on initial entry into the control room.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 30_000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSkillsOpen(false);
        setDossierOpen(false);
        setDepotOpen(false);
        setAtlasOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const index = Math.max(0, missions.findIndex((m) => m.id === save.currentMission));
  const selected = allMissions.find((m) => m.id === save.currentMission);
  const mission = selected?.reviewSkill && save.reviews[selected.reviewSkill]?.missionId !== selected.id
    ? missions[index] : selected ?? missions[index];
  useEffect(() => {
    if (mission.kind !== "terminal") return runnerFor(mission.language).subscribe(setRunnerStatus);
  }, [mission.kind, mission.language]);
  const { completions, reviews } = save;
  const calls = useMemo(
    () => maintenanceCalls(missions, reviewMissions, { completions, reviews }),
    [completions, reviews],
  );
  const dueMaintenanceCount = calls.filter((c) => Date.parse(c.state.dueAt) <= now).length;
  const rpg: RpgState = save.rpg?.retroHydrated ? save.rpg : hydrateRpg(save, missions, reviewMissions);
  const rpgLevel = levelFromXp(rpg.xp);
  const tool = TOOLS.find((item) => item.id === lockerOf(rpg).tool);
  const rpgAvatar = avatarById(rpg.avatarId);
  const unreadRpg = hasUnreadRpgRewards(rpg, dueMaintenanceCount);

  useEffect(() => {
    if (!save.rpg?.retroHydrated) {
      dispatch({ type: "rpg-hydrate", rpg });
    }
  }, [save.rpg, rpg, dispatch]);

  useEffect(() => {
    const prev = prevSaveRef.current;
    prevSaveRef.current = save;

    if (!pendingSubmissionRef.current) return;
    const submittedMissionId = pendingSubmissionRef.current;
    pendingSubmissionRef.current = null;
    if (!prev.rpg?.retroHydrated || !save.rpg?.retroHydrated) return;

    const reward = diffRpgReward(prev, save, submittedMissionId);
    if (!reward) return;
    setLastReward({ missionId: submittedMissionId, reward });

    if (!rpgPrefs.quietHud && reward.events.length > 0) {
      const nextToasts: RpgToastItem[] = reward.events.filter((event) => event.kind !== "tool-bonus").slice(0, 2).map((event) => ({
        id: `rpg-toast-${++toastCounterRef.current}`,
        event,
      }));
      setToasts((cur) => [...cur, ...nextToasts].slice(-2));
      for (const toast of nextToasts) {
        window.setTimeout(() => {
          setToasts((cur) => cur.filter((item) => item.id !== toast.id));
        }, 4000);
      }
    }

    if (rpgPrefs.soundEnabled && !rpgPrefs.quietHud) {
      if (reward.bossContained) playRpgCue("bossDown", true);
      else if (reward.leveledUp) playRpgCue("levelUp", true);
      else if (reward.shieldCracked) playRpgCue("shieldCrack", true);
      else if (reward.xpGained > 0) playRpgCue("pass", true);
    }
  }, [save, rpgPrefs.quietHud, rpgPrefs.soundEnabled]);
  const review = mission.reviewSkill ? save.reviews[mission.reviewSkill] : undefined;
  // A pass advances the schedule. Keep showing the just-finished workspace
  // until the next review actually starts.
  const reviewRound = review && (review.active ? review.round : review.round - 1);
  const noHelp = noHelpActive(mission, save);
  const replaying = inBlindRun(mission, save);
  const progress = blindProgress(save);
  const summary = save.blindHistory?.at(-1);
  const [dismissedSummary, setDismissedSummary] = useState<string>();
  const activeReplay = useRef<SaveData["blindRun"] | null>(save.blindRun);
  useLayoutEffect(() => {
    activeReplay.current = save.blindRun;
    setLastRun(null);
    setLastReward(null);
    setConfidence(null);
    return () => { activeReplay.current = null; };
  }, [save.blindRun]);
  const lockedSupport = noHelp || !!mission.reviewSkill || mission.assessment;
  const noHelpTitle = "No-help mode is on: every mission starts from Challenge.";
  const support = supportChoice(mission, save, allMissions);
  const code = codeFor(mission, save, allMissions);
  const system = mission.reviewSkill
    ? { name: mission.system, region: regionOf(mission), symbol: mission.symbol, missions: [mission] }
    : systemOf(mission);
  const run = lastRun?.missionId === mission.id ? lastRun : null;
  const interactiveTab = run?.interactiveCode
    ? mission.scene === "shore" ? "Field guide" : "Play"
    : null;
  const region = regionOf(mission);
  const currentRegionMeta = regionMeta(region);
  const currentTrack = currentRegionMeta.track;
  useEffect(() => {
    if (!mission.reviewSkill && save.lastMissionByTrack?.[currentTrack] !== mission.id) {
      dispatch({ type: "remember-mission", track: currentTrack, missionId: mission.id });
    }
  }, [currentTrack, mission, save.lastMissionByTrack, dispatch]);
  const regionSystems = systemsIn(region);
  const online = regionSystems.filter((s) => systemProgress(missions, s, save).state === "online").length;
  const assessment = missions.find((m) => m.region === region && m.assessment);
  const provenSkills = useMemo(
    () => skillReport(allMissions, { completions, reviews }).filter(
      (s) => s.evidence === "demonstrated" || s.evidence === "retained",
    ).length,
    [completions, reviews],
  );

  // On phones the document scrolls, so a long briefing can otherwise
  // leave the newly selected editor below its first line.
  useLayoutEffect(() => {
    if (window.matchMedia("(max-width: 820px)").matches) window.scrollTo(0, 0);
  }, [mission.id, mobilePane]);

  // The bench survives consecutive code missions. Start the new file at the
  // top, and give keyboard users a destination when Next mission disappears.
  const previousMission = useRef(mission.id);
  useLayoutEffect(() => {
    if (previousMission.current === mission.id) return;
    previousMission.current = mission.id;
    document.querySelector(".deck > .bench")?.scrollTo(0, 0);
    if (document.activeElement === document.body) {
      document.getElementById("mission-title")?.focus({ preventScroll: true });
    }
  }, [mission.id]);

  // Reveal a new successful submission once its reward receipt has settled.
  // Opening an old solution or checking examples should leave the editor alone.
  useLayoutEffect(() => {
    if (run?.mode !== "submit") return;
    const result = document.querySelector(".bench .restored-box");
    if (!result) return;
    const frame = requestAnimationFrame(() => result.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [run, lastReward]);

  const open = (missionId: string) => {
    setToasts([]);
    setMobilePane("brief");
    setLastRun(null);
    setLastReward(null);
    setConfidence(null);
    dispatch({ type: "open", missionId });
  };

  const openRewardPanel = (action: RewardPanel) => {
    setToasts([]);
    if (action !== "dossier") {
      setDossierOpen(false);
      setDepotSection(action === "depot" ? "orders" : action);
      setLastLoot(null);
      setDepotOpen(true);
    } else {
      setDossierOpen(true);
    }
  };

  const switchTrack = (track: TrackId) => {
    if (track === currentTrack) return;
    const entry = resumeTrack(missions, track, save, debugMode);
    if (entry) open(entry.id);
  };

  const regionIndex = Math.max(0, REGIONS.findIndex((r) => r.id === region));
  const jumpToRegion = (regionId: string) => {
    const entry = regionEntry(missions, regionId, save, true);
    if (entry) open(entry.id);
  };

  const fillableSolution =
    mission.kind === "code"
      ? mission.solution
      : mission.kind === "predict"
        ? mission.expectedOutput
        : mission.report?.answer ?? null;

  const buildRpgContext = (
    target: typeof mission,
    passed: boolean,
    extraRestores: string[],
  ): RpgSubmitContext => {
    const newlyRestored = new Set(passed ? [target.id, ...extraRestores] : []);
    const isDoneAfter = (mId: string) => newlyRestored.has(mId) || isRestored(save, mId);
    const targetSys = target.reviewSkill ? null : systemOf(target);
    const completesSystem = Boolean(
      passed &&
        targetSys &&
        !targetSys.missions.every((m) => isRestored(save, m.id)) &&
        targetSys.missions.every((m) => isDoneAfter(m.id)),
    );
    const regionMissions = missions.filter((m) => m.region === target.region);
    const completesRegion = Boolean(
      passed &&
        !target.reviewSkill &&
        !regionMissions.every((m) => isRestored(save, m.id)) &&
        regionMissions.every((m) => isDoneAfter(m.id)),
    );
    const completedTracksCount = TRACKS.filter((tr) =>
      missions.filter((m) => regionMeta(m.region).track === tr.id).some((m) => isDoneAfter(m.id)),
    ).length;
    const hasRetainedSkill = skillReport([...missions, ...reviewMissions], save).some(
      (s) => s.evidence === "retained",
    );
    const allCampaignRestored = missions.every((m) => isDoneAfter(m.id));
    return {
      missionKind: target.kind,
      region: target.region,
      system: target.system,
      isAssessment: Boolean(target.assessment),
      completesSystem,
      completesRegion,
      dueMaintenanceCount,
      completedTracksCount,
      hasRetainedSkill,
      allCampaignRestored,
    };
  };

  const debugPassMission = () => {
    if (mission.reviewSkill && (!review || !review.active || review.missionId !== mission.id)) return;
    pendingSubmissionRef.current = mission.id;
    if (mission.reviewSkill && review) {
      dispatch({
        type: "review-submitted",
        skill: mission.reviewSkill,
        missionId: mission.id,
        round: review.round,
        passed: true,
        rpgContext: buildRpgContext(mission, true, []),
      });
      setNow(Date.now());
      return;
    }
    const targetSystem = systemOf(mission);
    const finishesSystem = !isRestored(save, mission.id) && targetSystem.missions.every((m) => m === mission || isRestored(save, m.id));
    dispatch({
      type: "submitted",
      missionId: mission.id,
      passed: true,
      support: supportFor(mission, save, allMissions),
      alsoRestores: [],
      rpgContext: buildRpgContext(mission, true, []),
      noHelp: false,
    });
    if (finishesSystem) setEnergized(targetSystem.name);
  };

  const debugCompleteRegion = () => {
    const inRegion = missions.filter((m) => m.region === region);
    const target = inRegion.find((m) => !isRestored(save, m.id)) ?? inRegion[0];
    if (!target) return;
    const rest = inRegion.filter((m) => m !== target && !isRestored(save, m.id)).map((m) => m.id);
    pendingSubmissionRef.current = target.id;
    dispatch({
      type: "submitted",
      missionId: target.id,
      passed: true,
      support: "challenge",
      alsoRestores: rest,
      rpgContext: buildRpgContext(target, true, rest),
      noHelp: false,
    });
  };

  async function execute(requested: RunMode) {
    if (busy || (mission.reviewSkill && !review?.active)) return;
    const target = mission;
    // Predict missions only ever check: running the program would give the answer away.
    const predicting = target.kind === "predict";
    if (predicting && !code.trim()) return;
    const mode: RunMode = predicting ? "submit" : requested;
    const inspecting = target.kind === "code" && target.inspection !== null && save.verdicts?.[target.id] === undefined;
    if (inspecting && mode === "submit") return;
    const prediction = predicting ? code : undefined;
    const chosenConfidence = mode === "submit" ? confidence : null;
    const seconds = submissionTime();
    setBusy(mode);
    const outcome =
      target.kind === "terminal"
        ? await relay.check(target, mode, code, reviewRound)
        : await runnerFor(target.language).run(
            predicting ? target.program : inspecting ? target.starters.standard : code,
            predicting || inspecting ? "" : target.checks,
            !predicting && !inspecting && mode === "submit" ? target.hiddenChecks : "",
            target.language === "sql" ? { mode: "sql", setup: target.setup } : { setup: target.setup, subject: target.subject },
          );
    if (outcome.kind === "finished" && target.kind === "code" && target.inspection && !inspecting) {
      outcome.result.checks.unshift(leaveCorrectCheck(target.inspection, target.starters.standard, code));
    }
    setBusy(null);
    // A result from a different replay must never update the restored attempt.
    if (activeReplay.current === null) return;
    if (activeReplay.current !== save.blindRun &&
        (activeReplay.current?.missionIds.includes(target.id) || inBlindRun(target, save))) return;
    const interactiveCode = (target.scene === "arcade" || target.scene === "shore") && outcome.kind === "finished" &&
      !outcome.result.error && outcome.result.checks.some(c => !c.hidden) &&
      outcome.result.checks.every(c => c.hidden || c.passed) ? code : undefined;
    const passed =
      outcome.kind === "finished" &&
      (predicting
        ? outcome.result.error === null && comparePrediction(code, outcome.result.stdout).passed
        : passedAll(outcome.result));
    const key = ++runCount;
    setLastRun((previous) => ({
      missionId: target.id, mode, outcome, key, prediction, interactiveCode,
      // Resume a draft at the same feedback step. Replays have their own run history.
      failedSubmits: nextFailedSubmits(previous, target.id, mode, passed,
        review?.active || !isRestored(save, target.id) ? save.submits[target.id] : 0),
    }));
    if (mode !== "submit") {
      setLastReward(null);
      return;
    }
    setConfidence(null);

    recordSubmission(passed, chosenConfidence, seconds);
  }

  function submissionTime() {
    return noHelp && save.noHelp?.timer ? elapsedRef.current : undefined;
  }

  function recordSubmission(passed: boolean, chosenConfidence: Confidence | null, seconds?: number) {
    const target = mission;
    // Passing a region's final mission restores the rest of that region.
    const alsoRestores =
      passed && target.assessment
        ? missions.filter((m) => m !== target && m.region === target.region && !isRestored(save, m.id)).map((m) => m.id)
        : [];
    const rpgContext = buildRpgContext(target, passed, alsoRestores);
    pendingSubmissionRef.current = target.id;
    if (target.reviewSkill && review) {
      dispatch({
        type: "review-submitted",
        skill: target.reviewSkill,
        missionId: target.id,
        round: review.round,
        passed,
        confidence: chosenConfidence ?? undefined,
        rpgContext,
      });
      setNow(Date.now());
      return;
    }
    dispatch({
      type: "submitted",
      missionId: target.id,
      passed,
      support: supportFor(target, save, allMissions),
      alsoRestores,
      unrewarded: skippedWithoutXp(missions, save, target).map((m) => m.id),
      solutionViewed: Boolean(save.solutionsViewed?.[target.id]),
      projectCode: passed && target.assessment && target.kind === "code" ? code : undefined,
      confidence: chosenConfidence ?? undefined,
      noHelp,
      seconds,
      rpgContext,
    });

    if (passed && !isRestored(save, target.id)) {
      const targetSystem = systemOf(target);
      const finishesSystem = targetSystem.missions.every((m) => m === target || isRestored(save, m.id));
      if (finishesSystem) setEnergized(targetSystem.name);
    }
  }

  function onVerdict(flagged: number[]) {
    if (!mission.inspection || busy || save.verdicts?.[mission.id]) return null;
    const score = scoreVerdict(mission.inspection.faults, flagged);
    dispatch({ type: "verdict", missionId: mission.id, flagged, correct: score.correct });
    if (score.correct) {
      setLastRun(null);
      setLastReward(null);
      if (!mission.inspection.faults.length) recordSubmission(true, null, submissionTime());
    }
    return verdictFeedback(mission.inspection, score);
  }

  return (
    <div className={rpgPrefs.quietHud ? "game focus-mode" : "game"}>
      <header className="topbar">
        <div className="brand">
          <span className="wordmark">
            <img src="/favicon.svg" width="34" height="34" alt="" />
            <span>Outpost</span>
          </span>
          <button
            className="region-switcher"
            data-tour="region-switcher"
            onClick={() => setAtlasOpen(true)}
            title={`Open the Station Atlas to browse all ${REGIONS.length} acts or search missions`}
            aria-haspopup="dialog"
            aria-label={`Open station atlas. Currently in ${currentRegionMeta.act}, ${currentRegionMeta.name}, ${online} of ${regionSystems.length} systems online.`}
          >
            <MenuIcon name="map" />
            Atlas
            <span className="region-switcher-name">{currentRegionMeta.name}</span>
            <span className="region-switcher-count">
              {online}/{regionSystems.length} online
            </span>
            <kbd>{MOD_KEY}+K</kbd>
          </button>
        </div>
        <a
          className="repo-link"
          href="https://github.com/DylanM05/outpost"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Outpost source code on GitHub (opens in a new tab)"
          title="Source on GitHub"
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          <span>GitHub</span>
        </a>
        <div className="topbar-actions" data-tour={rpgPrefs.quietHud ? undefined : "topbar-tools"}>
          {!rpgPrefs.quietHud && (
            <>
              <button
                type="button"
                aria-haspopup="dialog"
                className="quiet dossier-trigger"
                style={finishStyle(rpg)}
                aria-label={`Engineer dossier, ${rpg.callsign}, level ${rpgLevel.level}`}
                title="Open Engineer Dossier, avatars, commendations & 12-week log"
                onClick={() => setDossierOpen(true)}
              >
                <img
                  src={rpgAvatar.src}
                  alt=""
                  width={22}
                  height={22}
                  className="topbar-avatar"
                  aria-hidden="true"
                />
                <span className="topbar-lvl">LVL {rpgLevel.level}</span>
                <span className="level-line" aria-hidden="true" style={{ width: `${100*rpgLevel.xpIntoLevel/rpgLevel.xpToNextLevel}%` }} />
                <span className="topbar-callsign">{rpg.callsign}</span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                className="quiet depot-trigger"
                aria-label={`Orders and supply depot, ${rpg.salvage} salvage, ${rpg.shields} shields, ${rpg.spree} clean spree, ${streakStatus(rpg).days} day streak${unreadRpg ? ", rewards available" : ""}`}
                title="Open Supply Depot, Crates & Daily Orders"
                onClick={() => openRewardPanel("depot")}
              >
                <span>Orders</span>
                <span className="rpg-stat">◆ {rpg.salvage}</span>
                {unreadRpg && <span className="rpg-unread-dot" aria-label="Unclaimed rewards" />}
              </button>
              <button type="button" aria-haspopup="dialog" className="quiet locker-trigger" onClick={() => openRewardPanel("locker")}
                title={tool ? `${tool.name} equipped. ${toolPayout(tool)} ${tool.condition}` : "Equip tools and customize your portrait"}>
                {tool && <img src={`/art/tools/${tool.id}.svg`} width="22" height="22" alt="" />}
                Locker
              </button>
            </>
          )}
          {rpgPrefs.quietHud && (
            <button type="button" className="quiet exit-focus" onClick={toggleFocus}>Exit focus</button>
          )}
          <ProgressMenu
            now={now}
            localSaveAvailable={localSaveAvailable}
            save={save}
            dispatch={(action) => {
              if (action.type === "load") {
                setRestoreCount(count => count + 1);
                setLastRun(null);
                setLastReward(null);
              }
              dispatch(action);
            }}
            debugMode={debugMode}
            rpgPrefs={rpgPrefs}
            onToggleDebug={() => toggleDebugMode(!debugMode)}
            onToggleQuietHud={toggleFocus}
            onRewardPanel={openRewardPanel}
            onToggleSound={() => updateRpgPrefs({ soundEnabled: !rpgPrefs.soundEnabled })}
            onStartTour={() => setTourOpen(true)}
          />
        </div>
      </header>
      <nav className="learning-bar" aria-label="Learning tools" data-tour={rpgPrefs.quietHud ? "topbar-tools" : undefined}>
        <div className="track-switcher" role="group" aria-label="Learning path">
          <select
            aria-label="Learning path"
            value={currentTrack}
            onChange={(event) => switchTrack(event.target.value as TrackId)}
          >
            {TRACKS.map((track) => (
              <option key={track.id} value={track.id}>{track.name}</option>
            ))}
          </select>
          {TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              className={track.id === currentTrack ? "active" : undefined}
              aria-pressed={track.id === currentTrack}
              title={`Switch to the ${track.name} path`}
              onClick={() => switchTrack(track.id)}
            >
              <span className="track-short">{track.shortName}</span>
              <span className="track-full">{track.name}</span>
            </button>
          ))}
        </div>
        <RouteMeter missions={missions} save={save} dispatch={dispatch} unlockAll={debugMode} />
        <label className="support-picker" title="Controls how much starter code and lesson guidance you get">
          <span>Support</span>
          <select
            value={lockedSupport ? "challenge" : (profile.fixedSupport ?? "adaptive")}
            disabled={lockedSupport}
            title={noHelp ? noHelpTitle : undefined}
            onChange={(e) => dispatch({ type: "set-support", support: e.target.value as SupportLevel | "adaptive" })}
          >
            <option value="adaptive">Adaptive</option>
            {SUPPORT_LEVELS.map((level) => (
              <option key={level} value={level}>
                {SUPPORT_LABEL[level]}
              </option>
            ))}
          </select>
          {noHelp && <span className="sr-only">{noHelpTitle}</span>}
        </label>
        <label className="support-picker">
          <input type="checkbox" checked={replaying || (save.noHelp?.enabled ?? false)} disabled={replaying || !!busy}
            onChange={e => dispatch({ type: "set-no-help", enabled: e.target.checked, timer: save.noHelp?.timer ?? false })} />
          No help
        </label>
        {noHelp && (
          <label className="support-picker timer-toggle">
            <input type="checkbox" checked={save.noHelp?.timer ?? false}
              onChange={e => dispatch({ type: "set-no-help", enabled: save.noHelp?.enabled ?? false, timer: e.target.checked })} />
            Timer
          </label>
        )}
        <button
          aria-haspopup="dialog"
          className="quiet skills-trigger"
          title="Inspect skills you've practiced, demonstrated, or retained"
          onClick={() => setSkillsOpen(true)}
        >
          Skills
          {provenSkills > 0 && <span className="topbar-badge">{provenSkills}</span>}
        </button>
        <button
          className="quiet guide-trigger"
          title="Walk through the control room panels and shortcuts"
          onClick={() => setTourOpen(true)}
        >
          Guide
        </button>
      </nav>
      {save.blindRun ? (
        <aside className="legacy-credit">
          <span role="status">Blind replay: {regionMeta(save.blindRun.region).name} · {progress.done}/{progress.total} passed</span>
          <button className="quiet" onClick={() => dispatch({ type: "blind-end" })}>
            {progress.done === progress.total ? "Finish replay" : "End replay"}
          </button>
        </aside>
      ) : summary && summary.endedAt !== dismissedSummary && (
        <aside className="legacy-credit">
          <span role="status">Blind replay finished: {summary.clean} of {summary.total} clean, {summary.passed} passed.</span>
          <button className="quiet" onClick={() => setDismissedSummary(summary.endedAt)}>Dismiss</button>
        </aside>
      )}

      {!rpgPrefs.quietHud && rpg.legacyCredit && !rpg.legacyCredit.dismissed && (
        <aside className="legacy-credit" aria-label="Returning engineer rewards">
          <span>
            <strong>Welcome back, engineer.</strong>{" "}
            Your earlier work earned {(rpg.legacyCredit.campaignXp + rpg.legacyCredit.maintenanceXp + rpg.legacyCredit.restorationXp).toLocaleString()} XP
            {" "}and {rpg.legacyCredit.salvage.toLocaleString()} salvage.
          </span>
          <button className="quiet" onClick={() => setDossierOpen(true)}>View breakdown</button>
          <button className="quiet" onClick={() => dispatch({ type: "dismiss-legacy-credit" })}>Dismiss</button>
        </aside>
      )}

      {debugMode && (
        <div className="debug-bar" role="region" aria-label="Debug controls">
          <span className="debug-badge">Debug</span>
          <div className="debug-group">
            <button
              type="button"
              className="quiet"
              disabled={regionIndex <= 0}
              onClick={() => regionIndex > 0 && jumpToRegion(REGIONS[regionIndex - 1].id)}
            >
              Prev act
            </button>
            <label className="sr-only" htmlFor="debug-act-select">
              Jump to act
            </label>
            <select
              id="debug-act-select"
              value={region}
              onChange={(e) => jumpToRegion(e.target.value)}
            >
              {TRACKS.map((track) => (
                <optgroup key={track.id} label={track.name}>
                  {regionsInTrack(track.id).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.act}: {r.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              className="quiet"
              disabled={regionIndex >= REGIONS.length - 1}
              onClick={() => regionIndex < REGIONS.length - 1 && jumpToRegion(REGIONS[regionIndex + 1].id)}
            >
              Next act
            </button>
          </div>
          <div className="debug-group">
            <button
              type="button"
              className="quiet"
              disabled={noHelp || !fillableSolution}
              title="Insert the reference solution into the editor or answer box"
              onClick={() => fillableSolution && dispatch({ type: "edit", missionId: mission.id, code: fillableSolution })}
            >
              Fill solution
            </button>
            <button
              type="button"
              className="quiet"
              title="Mark the current mission complete immediately"
              onClick={debugPassMission}
            >
              Pass mission
            </button>
            <button
              type="button"
              className="quiet"
              title="Mark every mission in this act online"
              onClick={debugCompleteRegion}
            >
              Complete act
            </button>
          </div>
          <button type="button" className="quiet debug-exit" onClick={() => toggleDebugMode(false)}>
            Exit debug
          </button>
        </div>
      )}

      <Maintenance calls={calls} now={now} dispatch={dispatch} onOpen={() => {
        setLastRun(null);
        setLastReward(null);
        setConfidence(null);
        setMobilePane("brief");
      }} />

      <div className="mobile-tabs tablet-tabs" role="group" aria-label="Workspace view">
        <button
          aria-pressed={mobilePane !== "plant"}
          className={mobilePane !== "plant" ? "active" : undefined}
          onClick={() => setMobilePane("brief")}
        >
          Briefing &amp; workspace
        </button>
        <button
          aria-pressed={mobilePane === "plant"}
          className={mobilePane === "plant" ? "active" : undefined}
          onClick={() => setMobilePane("plant")}
        >
          {interactiveTab ?? "Station"} ({online}/{regionSystems.length} online)
        </button>
      </div>

      <div className="mobile-tabs" role="group" aria-label="Workspace panels">
        <button
          aria-pressed={mobilePane === "brief"}
          className={mobilePane === "brief" ? "active" : undefined}
          onClick={() => setMobilePane("brief")}
        >
          Briefing
        </button>
        <button
          aria-pressed={mobilePane === "bench"}
          className={mobilePane === "bench" ? "active" : undefined}
          onClick={() => setMobilePane("bench")}
        >
          {mission.kind === "terminal" ? "Terminal" : mission.kind === "predict" ? "Predict" : "Code"}
        </button>
        <button
          aria-pressed={mobilePane === "plant"}
          className={mobilePane === "plant" ? "active" : undefined}
          onClick={() => setMobilePane("plant")}
        >
          {interactiveTab ?? <>Station ({online}/{regionSystems.length})</>}
        </button>
      </div>

      <main className="deck" data-mobile-pane={mobilePane}>
        <Brief
          key={mission.id}
          mission={mission}
          missions={missions}
          system={system}
          save={save}
          support={support}
          assessment={assessment}
          unlockAll={debugMode}
          run={run}
          quietHud={rpgPrefs.quietHud}
          dispatch={dispatch}
          onOpen={open}
          onOpenAtlas={() => setAtlasOpen(true)}
          onReturnToWork={() => {
            setMobilePane("bench");
            requestAnimationFrame(() => {
              const input = mission.kind === "code" ? '.cm-content[contenteditable="true"]'
                : mission.kind === "predict" ? ".prediction textarea" : ".relay-terminal-screen textarea";
              document.querySelector<HTMLElement>(`.bench ${input}`)?.focus();
            });
          }}
          onReplay={() => {
            dispatch({ type: "replay", missionId: mission.id, hideExplanation: !!mission.explain });
            if (mission.inspection) setInspectionReplay(count => count + 1);
            setLastRun(null);
            setLastReward(null);
          }}
        />
        <Bench
          key={`${inspectionReplay}-${replaying ? save.blindRun?.startedAt : "campaign"}`}
          mission={mission}
          code={code}
          edited={mission.id in save.drafts}
          support={support}
          busy={busy}
          runnerStatus={runnerStatus}
          run={run}
          reviewRound={reviewRound}
          completed={!!mission.reviewSkill && !review?.active}
          systemOnline={!mission.reviewSkill && systemProgress(missions, system, save, debugMode).state === "online"}
          next={campaignContinuation(missions, save, mission, debugMode)}
          afterRestored={mission.explain && shownAsRestored(mission, save) && !save.explanationReplays?.includes(mission.id) && (
            <ExplainIt
              key={`${mission.id}-${restoreCount}`}
              explain={mission.explain}
              record={save.explanations?.[mission.id]}
              firstTime={!save.explanations || Object.keys(save.explanations).length === 0}
              onSave={(record) => dispatch({ type: "explain", missionId: mission.id, record })}
            />
          )}
          onEdit={(updated) => dispatch({ type: "edit", missionId: mission.id, code: updated })}
          onReset={() => dispatch({ type: "reset-code", missionId: mission.id })}
          onExecute={execute}
          onOpen={open}
          confidence={confidence}
          onConfidence={setConfidence}
          rpgReward={lastReward?.missionId === mission.id ? { ...lastReward.reward, onAction: openRewardPanel } : null}
          quietHud={rpgPrefs.quietHud}
          easierStart={easierStart(mission, save, support)}
          onEasierStart={() => {
            const level = easierStart(mission, save, support);
            if (level) dispatch({ type: "pin-support", missionId: mission.id, support: level });
          }}
          timer={noHelp && save.noHelp?.timer ? <NoHelpTimer missionId={mission.id} onTick={onTimerTick} /> : null}
          verdict={mission.inspection ? save.verdicts?.[mission.id] : undefined}
          onVerdict={onVerdict}
          noHelp={noHelp}
        />
        <Plant
          key={`plant-${mission.id}`}
          touring={tourOpen}
          missions={missions}
          systems={regionSystems}
          region={currentRegionMeta}
          save={save}
          mission={mission}
          energized={energized}
          run={run}
          unlockAll={debugMode}
          onOpen={open}
        />
      </main>

      {atlasOpen && (
        <AtlasDialog
          open
          currentRegion={region}
          currentMissionId={mission.id}
          missions={missions}
          save={save}
          unlockAll={debugMode}
          onClose={() => setAtlasOpen(false)}
          onOpen={open}
        />
      )}

      {skillsOpen && (
        <SkillsDialog
          open
          missions={missions}
          reviews={reviewMissions}
          save={save}
          unlockAll={debugMode}
          onClose={() => setSkillsOpen(false)}
          onOpen={open}
        />
      )}

      {dossierOpen && (
        <DossierDialog
          open
          save={save.rpg?.retroHydrated ? save : { ...save, rpg }}
          missions={missions}
          reviews={reviewMissions}
          onClose={() => setDossierOpen(false)}
          onLocker={() => openRewardPanel("locker")}
          onWeeklyGoal={(days) => dispatch({ type: "rpg-weekly-goal", days })}
          onSaveIdentity={(identity) => dispatch({ type: "rpg-set-identity", ...identity })}
        />
      )}

      {depotOpen && (
        <DepotDialog
          open
          rpg={rpg}
          initialSection={depotSection}
          onLocker={dispatch}
          dueMaintenanceCount={dueMaintenanceCount}
          shift={{
            assignments: shiftAssignments({ missions, current: mission, track: currentTrack, calls, now, save, rpg }),
            onSelect(assignment) {
              setDepotOpen(false);
              setMobilePane("brief");
              if (assignment.kind === "maintenance") {
                const { skill, mission: target, state } = assignment.call;
                setLastRun(null);
                setLastReward(null);
                setConfidence(null);
                dispatch({ type: "review-start", skill, missionId: target.id, state });
              } else if (assignment.mission.id !== mission.id) {
                open(assignment.mission.id);
              }
            },
          }}
          lastLoot={lastLoot}
          onClose={() => setDepotOpen(false)}
          onOpenCrate={(crateId) => {
            const roll: [number, number] = [Math.random(), Math.random()];
            const opened = openSupplyCrate(rpg, crateId, undefined, roll);
            if (!opened) return;
            setLastLoot(opened.loot);
            playRpgCue("crateOpen", rpgPrefs.soundEnabled && !rpgPrefs.quietHud);
            dispatch({ type: "rpg-open-crate", crateId, roll });
          }}
          onBuyItem={(item: DepotItemId) => dispatch({ type: "rpg-buy-item", item })}
          onClaimOrder={(orderId: OrderId) => dispatch({ type: "rpg-claim-order", orderId, dueMaintenanceCount })}
        />
      )}

      <ControlRoomTour
        open={tourOpen}
        language={mission.language}
        kind={mission.kind}
        quiet={rpgPrefs.quietHud}
        review={!!mission.reviewSkill}
        onClose={() => {
          setTourOpen(false);
          setMobilePane("brief");
          // Skipping the first step keeps the same pane, so the pane-change
          // effect alone would leave the tour's scroll offset in place.
          if (window.matchMedia("(max-width: 820px)").matches) window.scrollTo(0, 0);
        }}
        onFocusPane={setMobilePane}
      />

      <RpgToasts
        toasts={toasts}
        quiet={rpgPrefs.quietHud}
        onDismiss={(id) => setToasts((cur) => cur.filter((item) => item.id !== id))}
        onAction={openRewardPanel}
      />
    </div>
  );
}

const THEME_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: "system", label: "Auto" },
  { id: "light", label: "Day" },
  { id: "dark", label: "Night" },
];

function ProgressMenu({
  now,
  localSaveAvailable,
  save,
  dispatch,
  debugMode,
  rpgPrefs,
  onToggleDebug,
  onToggleQuietHud,
  onRewardPanel,
  onToggleSound,
  onStartTour,
}: {
  save: SaveData;
  dispatch: Dispatch<Action>;
  now: number;
  localSaveAvailable: boolean;
  debugMode: boolean;
  rpgPrefs: RpgPrefs;
  onToggleDebug(): void;
  onToggleQuietHud(): void;
  onRewardPanel(panel: "depot" | "dossier"): void;
  onToggleSound(): void;
  onStartTour(): void;
}) {
  const hasProgress = useMemo(() => Object.values(save.completions).some(entries => entries.length > 0), [save.completions]);
  const protection = useSaveProtection(localSaveAvailable, hasProgress, now);
  const [message, setMessage] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemePreference>(() => loadTheme());
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const closeMenu = () => {
    const menu = detailsRef.current;
    if (!menu?.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  };

  useEffect(() => {
    const closeOnOutside = (event: Event) => {
      if (detailsRef.current?.open && !detailsRef.current.contains(event.target as Node)) {
        detailsRef.current.open = false;
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("focusin", closeOnOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("focusin", closeOnOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const chooseTheme = (next: ThemePreference) => {
    setTheme(next);
    applyTheme(next);
  };

  const download = () => {
    try {
      protection.setEvent(downloadProgress(save));
      setMessage("Download started. Check your downloads for the JSON file.");
    } catch {
      setMessage("Couldn't start the download. Please try again.");
    }
  };

  const restore = async (file: File) => {
    const backup = await file.text().then(parseSave).catch(() => null);
    if (!backup) {
      setMessage("That file isn't an Outpost backup, so nothing was changed.");
      return;
    }
    if (!window.confirm("Replace your current progress with this backup?")) return;
    const hydratedBackup = backup.rpg?.retroHydrated
      ? backup
      : { ...backup, rpg: hydrateRpg(backup, missions, reviewMissions) };
    protection.setEvent(recordBackupEvent("backup"));
    dispatch({ type: "load", save: hydratedBackup });
    setMessage("Backup restored.");
  };

  return (
    <details className="menu" ref={detailsRef} onToggle={e => {
      if (!e.currentTarget.open) setMessage(null);
      else e.currentTarget.querySelector(".menu-panel")?.scrollTo(0, 0);
    }}>
      <summary>
        <span>Progress</span>{protection.due && <span className="backup-due"> Backup due</span>}
      </summary>
      <div className="menu-panel" role="region" aria-label="Progress and settings">
        <div className="menu-heading">
          <h2>Progress &amp; settings</h2>
          <button type="button" aria-label="Close progress and settings" onClick={closeMenu}><MenuIcon name="close" /></button>
        </div>
        {protection.due && (
          <p className="menu-message backup-prompt">Save a copy before you switch devices or clear browser data.</p>
        )}
        <button className="menu-download" onClick={download}><MenuIcon name="download" />Download a backup</button>
        {protection.due && (
          <button onClick={() => {
            protection.setEvent(recordBackupEvent("later"));
            setMessage("We'll remind you in 24 hours.");
          }}>Remind me tomorrow</button>
        )}
        {message && <p className="menu-message" role="status">{message}</p>}
        <button onClick={() => fileInput.current?.click()}><MenuIcon name="restore" />Restore from a backup</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void restore(file);
            e.target.value = "";
          }}
        />
        {localSaveAvailable && (
          <>
            <p className="menu-message" role="status">
              {protection.status === "checking" && "Checking browser storage…"}
              {protection.status === "granted" && "Persistent storage is on. Clearing site data still removes your progress."}
              {protection.status === "denied" && "Persistent storage is off. Your browser may remove saves when space runs low."}
              {protection.status === "unavailable" && "Persistent storage is unavailable here. Keep a backup of your progress."}
            </p>
            {protection.status === "denied" && (
              <button onClick={protection.retry}>Request persistent storage</button>
            )}
          </>
        )}
        <hr className="menu-divider" />
        <div className="menu-section">
          <h3>Display shift</h3>
          <div className="theme-toggle" role="group" aria-label="Display theme">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={theme === option.id ? "active" : undefined}
                aria-pressed={theme === option.id}
                onClick={() => chooseTheme(option.id)}
              >
                <MenuIcon name={option.id} />{option.label}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="menu-toggle"
          aria-pressed={rpgPrefs.quietHud}
          onClick={() => {
            closeMenu();
            onToggleQuietHud();
          }}
        >
          <MenuIcon name="focus" />Focus mode: {rpgPrefs.quietHud ? "On" : "Off"}
        </button>
        <p className="menu-message">Mute sounds and hide alerts while you code. You still earn XP and rewards.</p>
        <button type="button" className="menu-toggle" aria-pressed={rpgPrefs.soundEnabled} onClick={onToggleSound}>
          <MenuIcon name="sound" />Sound effects: {rpgPrefs.soundEnabled ? "On" : "Off"}{rpgPrefs.quietHud && rpgPrefs.soundEnabled && " (muted)"}
        </button>
        {rpgPrefs.quietHud && (
          <>
            {(["dossier", "depot"] as const).map((panel) => (
              <button key={panel} aria-haspopup="dialog" onClick={() => {
                closeMenu();
                onRewardPanel(panel);
              }}>
                <MenuIcon name={panel === "dossier" ? "profile" : "orders"} />
                {panel === "dossier" ? "Engineer dossier" : "Orders and supply depot"}
              </button>
            ))}
          </>
        )}
        <hr className="menu-divider" />
        <button
          onClick={() => {
            closeMenu();
            onStartTour();
          }}
        >
          <MenuIcon name="guide" />Replay control room guide
        </button>
        <button
          className="menu-toggle"
          aria-pressed={debugMode}
          onClick={() => {
            closeMenu();
            onToggleDebug();
          }}
        >
          <MenuIcon name="debug" />Debug mode: {debugMode ? "On" : "Off"}
        </button>
        <button
          onClick={() => {
            closeMenu();
            dispatch({ type: "change-profile" });
          }}
        >
          <MenuIcon name="profile" />Change my experience answers
        </button>
        <hr className="menu-divider" />
        <button
          className="danger"
          onClick={() => {
            if (window.confirm("Erase all progress and start over? This can't be undone.")) {
              clearBackupEvent();
              void relay.eraseAll();
              dispatch({ type: "erase" });
            }
          }}
        >
          <MenuIcon name="erase" />Erase all progress
        </button>
      </div>
    </details>
  );
}
