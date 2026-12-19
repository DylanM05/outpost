import { finishStyle } from "./Locker";
import { FINISHES, TOOLS, lockerOf } from "../game/locker";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProjectSubmission } from "./ProjectSubmission";
import { PracticeWeek } from "./PracticeWeek";
import { streakStatus } from "../game/activity";
import { PortraitPicker } from "./PortraitPicker";
import { avatarById, type AvatarId } from "../content/avatars";
import { COMMENDATIONS } from "../content/commendations";
import type { Mission } from "../content/parse";
import { skillReport } from "../game/rules";
import {
  activeTitleFor,
  emptyRpgState,
  levelFromXp,
  localDateKey,
  rankForLevel,
  type RpgState,
} from "../game/rpg";
import type { SaveData } from "../game/save";

export interface DossierIdentityPatch {
  callsign: string;
  avatarId: AvatarId;
  activeTitle: string | null;
}

export interface DossierProps {
  open: boolean;
  save: SaveData;
  missions: Mission[];
  reviews: Mission[];
  onLocker?(): void;
  onWeeklyGoal?(days: number): void;
  onClose(): void;
  onSaveIdentity(identity: DossierIdentityPatch): void;
}

interface HeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

function buildHeatmap(activityDays: Record<string, number>, anchorDateKey: string): HeatmapCell[] {
  const parts = anchorDateKey.split("-").map(Number);
  const baseUtc =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? Date.UTC(parts[0], parts[1] - 1, parts[2])
      : Date.now();

  const cells: HeatmapCell[] = [];
  for (let offset = 83; offset >= 0; offset -= 1) {
    const dt = new Date(baseUtc - offset * 86_400_000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    const date = `${y}-${m}-${d}`;
    const count = activityDays[date] ?? 0;
    const level: HeatmapCell["level"] =
      count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    cells.push({ date, count, level });
  }
  return cells;
}

export function DossierDialog({
  open,
  save,
  missions,
  reviews,
  onLocker,
  onWeeklyGoal,
  onClose,
  onSaveIdentity,
}: DossierProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const rpg: RpgState = save.rpg ?? emptyRpgState();
  const [callsignDraft, setCallsignDraft] = useState(rpg.callsign);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setCallsignDraft(rpg.callsign);
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open, rpg.callsign]);

  const locker = lockerOf(rpg);
  const finish = FINISHES.find((item) => item.id === locker.finish);
  const tool = TOOLS.find((item) => item.id === locker.tool);
  const avatar = avatarById(rpg.avatarId);
  const levelInfo = levelFromXp(rpg.xp);
  const credit = rpg.legacyCredit;
  const rank = rankForLevel(levelInfo.level);
  const equippedTitle = activeTitleFor(rpg);
  const xpPct = Math.min(100, Math.round((levelInfo.xpIntoLevel / Math.max(1, levelInfo.xpToNextLevel)) * 100));

  const masteryCounts = useMemo(() => {
    const report = skillReport([...missions, ...reviews], save);
    const counts = { retained: 0, demonstrated: 0, practiced: 0, recognized: 0, untried: 0 };
    for (const s of report) counts[s.evidence] += 1;
    return counts;
  }, [missions, reviews, save]);

  const today = localDateKey();
  const heatmap = useMemo(() => buildHeatmap(rpg.activityDays, today), [rpg.activityDays, today]);
  const projects = missions.filter((m) => m.assessment && save.projectSubmissions?.[m.id]);
  const unlockedCount = Object.keys(rpg.badges).length;

  function commitCallsign() {
    const cleaned = callsignDraft.trim().slice(0, 24) || rpg.callsign;
    setCallsignDraft(cleaned);
    onSaveIdentity({ callsign: cleaned, avatarId: rpg.avatarId, activeTitle: rpg.activeTitle });
  }

  return (
    <dialog
      ref={dialog}
      className="rpg-dialog dossier-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="dossier-title"
    >
      <div className="dialog-head">
        <h2 id="dossier-title">Engineer dossier</h2>
        <button type="button" className="quiet" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="dialog-body dossier-body">
        <section className="dossier-card" style={finishStyle(rpg)}>
          <div className="dossier-portrait-frame">
            <img
              src={avatar.src}
              alt={avatar.name}
              width={80}
              height={80}
              className="dossier-portrait"
            />
          </div>
          <div className="dossier-meta">
            <div className="dossier-rank-row">
              <span className="rpg-level-plate">LV {levelInfo.level}</span>
              <strong className="dossier-callsign">{rpg.callsign}</strong>
              <span className="dossier-equipped-title">{equippedTitle}</span>
            </div>
            <p className="muted dossier-subrank">
              Station rank: {rank} · {rpg.xp} XP ({levelInfo.xpIntoLevel} / {levelInfo.xpToNextLevel} to LV{" "}
              {levelInfo.level + 1})
            </p>
            <div className="rpg-meter" aria-hidden="true">
              <span className="rpg-meter-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <div className="dossier-stats-row">
              <span>◆ {rpg.salvage} Salvage</span>
              <span>
                Shields {rpg.shields}/{rpg.maxShields}
              </span>
              <span>
                Clean Spree {rpg.spree} (best {rpg.bestSpree})
              </span>
              <span>
                Streak {streakStatus(rpg).days}d (best {rpg.bestStreak}d)
              </span>
            </div>
          </div>
        </section>

        {onLocker && (
          <div className="dossier-loadout">
            <span>{finish?.name} finish</span>
            <span>{tool?.name ?? "No tool equipped"}</span>
            <button className="quiet" onClick={onLocker}>Open locker</button>
          </div>
        )}

        {credit && (
          <section className="dossier-section" aria-labelledby="credit-heading">
            <h3 id="credit-heading">Returning engineer rewards</h3>
            <p>Already credited from your original save. Replays only add XP when you improve a clear.</p>
            <dl className="credit-breakdown">
              <dt>Campaign and projects</dt><dd>{credit.campaignXp.toLocaleString()} XP</dd>
              <dt>Maintenance calls</dt><dd>{credit.maintenanceXp.toLocaleString()} XP</dd>
              <dt>System and act bonuses</dt><dd>{credit.restorationXp.toLocaleString()} XP</dd>
              <dt>Total credited</dt><dd>{(credit.campaignXp + credit.maintenanceXp + credit.restorationXp).toLocaleString()} XP</dd>
              <dt>Depot rewards</dt><dd>{credit.salvage.toLocaleString()} salvage · {credit.crates} {credit.crates === 1 ? "crate" : "crates"}</dd>
            </dl>
          </section>
        )}

        {onWeeklyGoal && <PracticeWeek rpg={rpg} onChange={onWeeklyGoal} />}

        {projects.length > 0 && (
          <section className="dossier-section" aria-labelledby="portfolio-heading">
            <h3 id="portfolio-heading">Project portfolio ({projects.length})</h3>
            <p className="muted">Each project keeps its latest passing submission. Replaying leaves this copy intact.</p>
            {projects.map((mission) => <ProjectSubmission key={mission.id} mission={mission} save={save} />)}
          </section>
        )}

        <section className="dossier-section" aria-labelledby="dossier-identity-heading">
          <h3 id="dossier-identity-heading">Callsign & portrait</h3>
          <form
            className="dossier-callsign-form"
            onSubmit={(e) => {
              e.preventDefault();
              commitCallsign();
            }}
          >
            <label htmlFor="dossier-callsign-input">Callsign</label>
            <input
              id="dossier-callsign-input"
              type="text"
              maxLength={24}
              value={callsignDraft}
              onChange={(e) => setCallsignDraft(e.target.value)}
            />
            <button type="submit" className="quiet">
              Save callsign
            </button>
          </form>

          <PortraitPicker
            value={rpg.avatarId}
            onChange={(avatarId) => onSaveIdentity({
              callsign: callsignDraft.trim().slice(0, 24) || rpg.callsign,
              avatarId,
              activeTitle: rpg.activeTitle,
            })}
          />
        </section>

        <section className="dossier-section" aria-labelledby="dossier-mastery-heading">
          <h3 id="dossier-mastery-heading">Skill evidence</h3>
          <p className="muted">
            Each skill appears once, at the strongest level you have shown.
          </p>
          <div className="dossier-mastery-grid">
            <div className="mastery-stat">
              <strong>{masteryCounts.retained}</strong>
              <span>Retained</span>
            </div>
            <div className="mastery-stat">
              <strong>{masteryCounts.demonstrated}</strong>
              <span>Demonstrated</span>
            </div>
            <div className="mastery-stat">
              <strong>{masteryCounts.practiced}</strong>
              <span>Practiced</span>
            </div>
            <div className="mastery-stat">
              <strong>{masteryCounts.recognized}</strong>
              <span>Recognized</span>
            </div>
            <div className="mastery-stat">
              <strong>{masteryCounts.untried}</strong>
              <span>Not yet</span>
            </div>
          </div>
        </section>

        <section className="dossier-section" aria-labelledby="dossier-heatmap-heading">
          <div className="dossier-section-head">
            <h3 id="dossier-heatmap-heading">12-week field activity</h3>
            <span className="muted">84-day shift log</span>
          </div>
          <div className="heatmap-grid" role="img" aria-label="84-day engineering activity heatmap">
            {heatmap.map((cell) => (
              <span
                key={cell.date}
                className={`heatmap-cell level-${cell.level}`}
                title={`${cell.date}: ${cell.count} mission${cell.count === 1 ? "" : "s"}`}
              />
            ))}
          </div>
        </section>

        <section className="dossier-section" aria-labelledby="dossier-badges-heading">
          <div className="dossier-section-head">
            <h3 id="dossier-badges-heading">
              Commendations ({unlockedCount}/{COMMENDATIONS.length})
            </h3>
            <span className="muted">Unlock badges to equip frontier titles</span>
          </div>
          <ul className="commendations-grid">
            {COMMENDATIONS.map((badge) => {
              const unlockedAt = rpg.badges[badge.id];
              const unlocked = Boolean(unlockedAt);
              const isEquipped = rpg.activeTitle === badge.id;
              return (
                <li key={badge.id} className={`commendation-card${unlocked ? " unlocked" : " locked"}`}>
                  <div className="commendation-head">
                    <strong>{badge.name}</strong>
                    <span className="commendation-status">{unlocked ? "Earned" : "Locked"}</span>
                  </div>
                  <p className="muted">{badge.description}</p>
                  {badge.title && (
                    <div className="commendation-title-row">
                      <span className="title-chip">Title: {badge.title}</span>
                      {unlocked && (
                        <button
                          type="button"
                          className={`quiet${isEquipped ? " active" : ""}`}
                          aria-pressed={isEquipped}
                          onClick={() =>
                            onSaveIdentity({
                              callsign: callsignDraft.trim().slice(0, 24) || rpg.callsign,
                              avatarId: rpg.avatarId,
                              activeTitle: isEquipped ? null : badge.id,
                            })
                          }
                        >
                          {isEquipped ? "Unequip title" : "Equip title"}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </dialog>
  );
}
