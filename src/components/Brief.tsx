import { useRef, useState, type Dispatch } from "react";
import { allMissions, regionOf } from "../content";
import { SUPPORT_LEVELS, type Mission, type System } from "../content/parse";
import { regionMeta, trackOfRegion } from "../content/regions";
import { SKILLS } from "../content/skills";
import {
  canSkipAhead,
  canViewSolution,
  easierStart,
  hintsUnlocked,
  inBlindRun,
  isUnlocked,
  lessonStartsOpen,
  noHelpActive,
  blindReplayMissions,
  canStartBlindReplay,
  shownAsRestored,
  skippedWithoutXp,
  isRestored,
  starterChangesAtLevel,
  SUPPORT_LABEL,
  systemProgress,
  campaignContinuation,
  trackEntry,
  type SupportChoice,
} from "../game/rules";
import type { Action, SaveData } from "../game/save";
import { hasCleanCredit } from "../game/rpg";
import { adjacentMission } from "../game/route";
import { dueIn } from "../game/time";
import type { RunRecord } from "./Bench";
import { CrisisBossCard } from "./CrisisBossCard";
import { EasierStartOffer } from "./EasierStartOffer";
import { Markdown } from "./Markdown";
import { PracticeCheck } from "./PracticeCheck";
import { practiceFor } from "./practiceQuestions";

interface Props {
  mission: Mission;
  missions: Mission[];
  system: System;
  save: SaveData;
  support: SupportChoice;
  assessment: Mission | undefined;
  unlockAll?: boolean;
  run?: RunRecord | null;
  quietHud?: boolean;
  dispatch: Dispatch<Action>;
  onOpen(missionId: string): void;
  onOpenAtlas(): void;
  onReplay(): void;
  onReturnToWork?(): void;
}

// Says why adaptive support moved, in terms of the mission that moved it,
// only when the starter code at the new level actually differs.
function adaptation(mission: Mission, { level, step }: SupportChoice): string | null {
  if (!step) return null;
  const i = SUPPORT_LEVELS.indexOf(level);
  const prev =
    step.reason === "clean"
      ? SUPPORT_LEVELS[Math.max(0, i - 1)]
      : SUPPORT_LEVELS[Math.min(SUPPORT_LEVELS.length - 1, i + 1)];
  if (!starterChangesAtLevel(mission, level, prev)) return null;
  const from = allMissions.find((m) => m.id === step.missionId)?.title ?? "An earlier mission";
  return step.reason === "clean"
    ? `You solved ${from} without help, so this mission gives you less to start from: ${SUPPORT_LABEL[level]} support.`
    : `${from} took a few tries, so this mission gives you more to start from: ${SUPPORT_LABEL[level]} support.`;
}

function Subject({ code }: { code: string }) {
  return (
    <>
      <h2>The code you're testing</h2>
      <Markdown source={"```python\n" + code + "```"} />
    </>
  );
}

export function Brief({
  mission,
  missions,
  system,
  save,
  support: choice,
  assessment,
  unlockAll = false,
  run = null,
  quietHud = false,
  dispatch,
  onOpen,
  onOpenAtlas,
  onReplay,
  onReturnToWork,
}: Props) {
  const [section, setSection, pane] = useBriefSection();
  if (mission.reviewSkill) {
    return (
      <MaintenanceBrief
        mission={mission}
        save={save}
        dispatch={dispatch}
        onOpen={onOpen}
        missions={missions}
        quietHud={quietHud}
      />
    );
  }
  const fieldNote = save.notebook?.[mission.id] ?? { text: "", pinned: false };
  const support = choice.level;
  const skipped = isRestored(save, mission.id) ? [] : skippedWithoutXp(missions, save, mission);
  const noHelp = noHelpActive(mission, save);
  const restored = shownAsRestored(mission, save);
  const canImprove = restored && !quietHud && save.rpg && !hasCleanCredit(save.rpg, mission.id, save.completions[mission.id], mission.kind);
  const progress = systemProgress(missions, system, save, unlockAll);
  const revealed = Math.min(save.hintsRevealed[mission.id] ?? 0, mission.hints.length);
  const submits = save.submits[mission.id] ?? 0;
  const nothingRestoredYet = Object.keys(save.completions).length === 0;
  const offerSkip = canSkipAhead(save.profile) && nothingRestoredYet && assessment && !mission.assessment;
  const adapted =
    mission.kind === "code" && choice.source === "adaptive" && !restored ? adaptation(mission, choice) : null;
  const viewedSolution = Boolean(save.solutionsViewed?.[mission.id]);
  const showSolutionOffer = canViewSolution(mission, save);
  const offerEasier = easierStart(mission, save, choice);
  const showLessonShortcut = lessonStartsOpen(mission, save, support);
  const scansLeft = save.rpg?.inventory.diagnosticScans ?? 0;
  const scanActive = save.rpg?.scanActiveFor === mission.id;
  const practice = practiceFor(mission, save);

  const region = regionMeta(mission.region);
  const regionMissions = missions.filter((m) => m.region === mission.region);
  const positionInRegion = regionMissions.indexOf(mission) + 1;
  const prevMission = adjacentMission(missions, save, mission, -1, unlockAll);
  const nextStep = adjacentMission(missions, save, mission, 1, unlockAll);

  return (
    <section ref={pane} className="brief" data-tour="brief" aria-labelledby="mission-title">
      <div className="brief-context">
        <button
          className="brief-region-link"
          title="Open the Station Atlas to jump to another region or mission"
          onClick={onOpenAtlas}
        >
          <span className="act-plate">{region.act}</span>
          <span>{region.name}</span>
        </button>
        {positionInRegion > 0 && (
          <span className="brief-step-count">
            Mission {positionInRegion} of {regionMissions.length}
          </span>
        )}
      </div>

      <h1 id="mission-title" tabIndex={-1}>{mission.title}</h1>
      <p className="system-state">
        <span className={`dot ${progress.state}`} aria-hidden="true" />
        {progress.state === "online"
          ? `${system.name} is online`
          : progress.done > 0
            ? `${system.name} is offline, ${progress.done} of ${progress.total} repairs done`
            : `${system.name} is offline`}
      </p>

      <BriefLinks assessment={mission.assessment} current={section} onSelect={setSection} />
      <div id="brief-objective" hidden={section !== "objective"}>
        <div className="objective">
          <Markdown source={mission.objective} />
          {mission.subject && <Subject code={mission.subject} />}
        </div>

        {mission.assessment && (
          <CrisisBossCard
            regionId={mission.region}
            missionId={mission.id}
            run={run}
            restored={restored}
            submits={submits}
            terminal={mission.kind === "terminal"}
            quiet={quietHud}
          />
        )}

        {offerSkip && (
          <div className="skip-ahead">
            <p>
              You said you can already program. You can go straight to the final mission. Passing it restores this
              act. Other acts keep their own progress.
            </p>
            <button onClick={() => onOpen(assessment.id)}>Open {assessment.title}</button>
          </div>
        )}

        {practice && <PracticeCheck key={mission.id} question={practice} kind={mission.kind} onReturn={onReturnToWork} />}
        {adapted && <p className="adapt-note">{adapted}</p>}
        {skipped.length > 0 && (
          <p className="adapt-note">
            You haven't done {skipped.map((m) => m.title).join(" or ")} yet. You can ship without it, but it'll be
            marked done with no XP. Play it first to earn its XP, or come back to it later.
          </p>
        )}

        {restored && !inBlindRun(mission, save) && (
          <div className="restored-note">
            <p>
              Replaying replaces your draft with starter code and clears your hints. Your repair stays complete.
            </p>
            {canImprove && (
              <>
                <p>Earn clean credit by solving it without hints, scans or the reference solution.</p>
                <button
                  className="primary"
                  onClick={() => {
                    onReplay();
                    dispatch({ type: "pin-support", missionId: mission.id, support: "challenge" });
                  }}
                >
                  Replay on Challenge
                </button>
              </>
            )}
            <button className="quiet" onClick={onReplay}>
              Replay this mission
            </button>
          </div>
        )}

        {noHelp && !inBlindRun(mission, save) && save.helpedAttempts?.includes(mission.id) && (
          <p className="adapt-note">
            You started this attempt with help, so passing it won't count as a no-help pass.
            {save.hintsRevealed[mission.id] || save.solutionsViewed?.[mission.id]
              ? " Replay it after you pass to try again without help."
              : " Reset the code to start over without help."}
          </p>
        )}

        {canStartBlindReplay(missions, save, mission.region) && (
          <div className="restored-note">
            <button className="quiet" onClick={() => dispatch({
              type: "blind-start", region: mission.region,
              missionIds: blindReplayMissions(missions, mission.region).map(m => m.id),
            })}>
              Blind replay this region
            </button>
            <p className="note">Replay this region with no help. Your saved code returns when you end the replay. Replay drafts are discarded.</p>
          </div>
        )}

        <Markdown source={mission.briefing} />

        {showLessonShortcut && (
          <button type="button" className="lesson-link" onClick={() => setSection("lesson")}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
            </svg>
            Read lesson on{" "}
            {mission.skills.map((s) => SKILLS[s].name.toLowerCase()).join(", ")}
          </button>
        )}
        {system.missions.length > 1 && (
          <details className="repair-list">
            <summary>
              {system.name} repairs ({progress.done}/{progress.total})
            </summary>
            <ol className="repairs" aria-label={`${system.name} repairs`}>
              {system.missions.map((step) => {
                const state = shownAsRestored(step, save)
                  ? "done"
                  : isUnlocked(missions, save, missions.indexOf(step), unlockAll)
                    ? "open"
                    : "locked";
                const here = step === mission;
                return (
                  <li
                    key={step.id}
                    className={`repair ${state}${here ? " current" : ""}`}
                    aria-current={here ? "step" : undefined}
                  >
                    {here || state === "locked" ? (
                      <span>{step.title}</span>
                    ) : (
                      <button className="link" onClick={() => onOpen(step.id)}>
                        {step.title}
                      </button>
                    )}
                    {step.kind === "predict" && <span className="tag">Predict</span>}
                    <span className="sr-only">
                      {state === "done" ? ", done" : state === "locked" ? ", locked" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </details>
        )}

        {(prevMission || nextStep) && (
          <nav className="mission-pager" aria-label="Adjacent missions">
            {prevMission ? (
              <button className="pager-btn prev" onClick={() => onOpen(prevMission.id)}>
                <span className="pager-dir">Previous</span>
                <span className="pager-title">{prevMission.title}</span>
              </button>
            ) : (
              <span />
            )}
            {nextStep && (
              <button className="pager-btn next" onClick={() => onOpen(nextStep.id)}>
                <span className="pager-dir">Next</span>
                <span className="pager-title">{nextStep.title}</span>
              </button>
            )}
          </nav>
        )}
      </div>
      <section id="brief-lesson" hidden={section !== "lesson"}>
        <h2>{mission.skills.map((s) => SKILLS[s].name).join(", ")}</h2>
        <Markdown source={mission.concept} />
      </section>
      <section className="hints" id="brief-hints" hidden={section !== "hints"} aria-labelledby="hints-title">
        <h2 id="hints-title">Hints</h2>
        {hintsUnlocked(mission, save) && revealed > 0 && (
          <ol>
            {mission.hints.slice(0, revealed).map((hint) => (
              <li key={hint}>
                <Markdown source={hint} />
              </li>
            ))}
          </ol>
        )}
        {!hintsUnlocked(mission, save) ? (
          <p className="note">
            Hints unlock after your second submission{submits === 1 ? ". One more to go." : "."}
          </p>
        ) : revealed < mission.hints.length ? (
          <button className="quiet" onClick={() => dispatch({ type: "reveal-hint", missionId: mission.id })}>
            Show hint {revealed + 1} of {mission.hints.length}
          </button>
        ) : (
          <p className="note">That's every hint for this mission.</p>
        )}
        {!quietHud && !restored && !noHelp && scanActive && (
          <p className="scan-active-note">
            Diagnostic scan active — clue unlocked and first-pass telemetry boosted.
          </p>
        )}
        {!quietHud && !restored && !noHelp && !scanActive && scansLeft > 0 && (
          <div className="diagnostic-scan-row">
            <button
              type="button"
              className="quiet scan-trigger"
              onClick={() => {
                dispatch({ type: "rpg-activate-scan", missionId: mission.id });
                if (revealed < mission.hints.length) {
                  dispatch({ type: "reveal-hint", missionId: mission.id });
                }
              }}
            >
              Run diagnostic scan ({scansLeft} left)
            </button>
          </div>
        )}
        {offerEasier && (
          <EasierStartOffer
            level={offerEasier}
            onSwitch={() => dispatch({ type: "pin-support", missionId: mission.id, support: offerEasier })}
          />
        )}
        {!noHelp && (showSolutionOffer || viewedSolution) &&
          mission.solution.trim() !== "" &&
          (viewedSolution ? (
            <details className="solution-reveal" open>
              <summary>Reference solution (counts as practice)</summary>
              <pre tabIndex={0}>
                <code>{mission.solution}</code>
              </pre>
            </details>
          ) : (
            <div className="solution-offer">
              <p className="note">
                Still stuck after hints and retries? Compare your draft against the reference solution.
              </p>
              <button
                type="button"
                className="quiet"
                onClick={() => dispatch({ type: "view-solution", missionId: mission.id })}
              >
                Compare with reference solution
              </button>
            </div>
          ))}
        <p className="note">
          {mission.kind === "predict"
            ? "A correct prediction shows recognition. Predict without hints to demonstrate Reading code when this mission covers it."
            : mission.inspection
            ? "Inspecting this change counts as practice. Write a solution of your own to demonstrate the skill."
            : viewedSolution
            ? "You opened the reference solution on this attempt, so this mission counts as practice now. Replay without it later to demonstrate the skill."
            : support === "guided" && mission.kind !== "terminal"
              ? "Guided missions count as practice. To demonstrate a skill, solve a mission at Standard or Challenge support without hints."
              : revealed > 0
                ? "This attempt counts as practice now. Replay the mission later without hints to demonstrate the skill."
                : "Hints are always fine to use. Solving this without them demonstrates the skill."}
        </p>
      </section>

      <div className="field-tools" id="brief-field-tools" hidden={section !== "field-tools"}>
        <button
          type="button"
          className="quiet"
          aria-pressed={fieldNote.pinned}
          onClick={() =>
            dispatch({
              type: "field-note",
              missionId: mission.id,
              note: { ...fieldNote, pinned: !fieldNote.pinned },
            })
          }
        >
          {fieldNote.pinned ? "Pinned" : "Pin repair"}
        </button>
        <label>
          Field note
          <textarea
            aria-label="Field note"
            placeholder="What would you check first next time?"
            rows={6}
            value={fieldNote.text}
            onChange={(event) =>
              dispatch({
                type: "field-note",
                missionId: mission.id,
                note: { ...fieldNote, text: event.target.value },
              })
            }
          />
          <p className="note">
            Find your notes and pins in Atlas → Notebook. Progress backups include your notes.
          </p>
        </label>
      </div>
    </section>
  );
}

type Section = "objective" | "lesson" | "hints" | "field-tools";

function useBriefSection() {
  const [section, select] = useState<Section>("objective");
  const pane = useRef<HTMLElement>(null);
  function setSection(next: Section) {
    select(next);
    const brief = pane.current;
    if (!brief) return;
    brief.scrollTop = 0;
    if (brief.getBoundingClientRect().top < 45) brief.scrollIntoView({ block: "start" });
    brief.querySelector<HTMLButtonElement>(`[aria-controls="brief-${next}"]`)?.focus({ preventScroll: true });
  }
  return [section, setSection, pane] as const;
}

function BriefLinks({
  assessment,
  maintenance,
  current,
  onSelect,
}: {
  assessment?: boolean;
  maintenance?: boolean;
  current: Section;
  onSelect(section: Section): void;
}) {
  const links: [Section, string][] = maintenance
    ? [
        ["objective", "Objective"],
        ["hints", "Hints"],
      ]
    : [
        ["objective", "Objective"],
        ["lesson", assessment ? "Reference" : "Lesson"],
        ["hints", "Hints"],
        ["field-tools", "Notes"],
      ];

  return (
    <div className="panel-links" role="group" aria-label="Briefing sections">
      {links.map(([section, label]) => (
        <button
          type="button"
          key={section}
          aria-controls={`brief-${section}`}
          aria-pressed={current === section}
          onClick={() => onSelect(section)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function MaintenanceBrief({
  mission,
  save,
  dispatch,
  onOpen,
  missions,
  quietHud = false,
}: Pick<Props, "mission" | "save" | "dispatch" | "onOpen" | "missions" | "quietHud">) {
  const [section, setSection, pane] = useBriefSection();
  const state = save.reviews[mission.reviewSkill!];
  const revealed = Math.min(save.hintsRevealed[mission.id] ?? 0, mission.hints.length);
  const scansLeft = save.rpg?.inventory.diagnosticScans ?? 0;
  const scanActive = save.rpg?.scanActiveFor === mission.id;
  const track = trackOfRegion(regionOf(mission));
  const campaign = campaignContinuation(missions, save, mission) ?? trackEntry(missions, track, save) ?? missions[0];

  return (
    <section ref={pane} className="brief" data-tour="brief" aria-labelledby="mission-title">
      <h1 id="mission-title" tabIndex={-1}>{mission.title}</h1>
      <p className="system-state">
        <span className={`dot ${state?.active ? "underway" : "online"}`} aria-hidden="true" />
        Maintenance call at the {mission.system.toLowerCase()}
      </p>

      <BriefLinks maintenance current={section} onSelect={setSection} />
      <div id="brief-objective" hidden={section !== "objective"}>
        <div className="objective">
          <Markdown source={mission.objective} />
          {mission.subject && <Subject code={mission.subject} />}
        </div>
        {state?.active ? (
          <p className="call-note">
            Solve this new fault from what you remember. There's no lesson here, but documentation is welcome.
          </p>
        ) : (
          <div className="restored-note" role="status">
            <p>
              Maintenance complete. The next call for this skill arrives{" "}
              {state ? dueIn(state.dueAt, Date.now()) : "later"}. Open Skills to see your evidence.
            </p>
          </div>
        )}
        <button
          type="button"
          className="quiet return-button"
          value={campaign.id}
          onClick={event => onOpen(event.currentTarget.value)}
        >
          Return to campaign
        </button>

        <Markdown source={mission.briefing} />
      </div>

      <section className="hints" id="brief-hints" hidden={section !== "hints"} aria-labelledby="hints-title">
        <h2 id="hints-title">Need a reminder?</h2>
        {revealed > 0 && (
          <ol>
            {mission.hints.slice(0, revealed).map((hint) => (
              <li key={hint}>
                <Markdown source={hint} />
              </li>
            ))}
          </ol>
        )}
        {revealed < mission.hints.length && (
          <button
            className="quiet"
            disabled={!state?.active}
            onClick={() => dispatch({ type: "reveal-hint", missionId: mission.id })}
          >
            Show hint {revealed + 1} of {mission.hints.length}
          </button>
        )}
        {!quietHud && state?.active && scanActive && (
          <p className="scan-active-note">
            Diagnostic scan active — clue unlocked and first-pass telemetry boosted.
          </p>
        )}
        {!quietHud && state?.active && !scanActive && scansLeft > 0 && (
          <div className="diagnostic-scan-row">
            <button
              type="button"
              className="quiet scan-trigger"
              onClick={() => {
                dispatch({ type: "rpg-activate-scan", missionId: mission.id });
                if (revealed < mission.hints.length) {
                  dispatch({ type: "reveal-hint", missionId: mission.id });
                }
              }}
            >
              Run diagnostic scan ({scansLeft} left)
            </button>
          </div>
        )}
        <p className="note">
          Hints make this call practice, and so do three or more submissions. Either way, the call comes back
          sooner. Nothing you've already earned is taken away.
        </p>
      </section>
    </section>
  );
}
