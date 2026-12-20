import "./records.css";
import { MenuIcon } from "./MenuIcon";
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
import { EVIDENCE_LABEL, skillReport } from "../game/rules";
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

const sections = [
  { name: "Overview", icon: "system" },
  { name: "Identity", icon: "profile" },
  { name: "Badges", icon: "done" },
  { name: "Portfolio", icon: "projects" },
] as const;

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
  const [section, setSection] = useState<typeof sections[number]["name"]>("Overview");
  const rpg: RpgState = save.rpg ?? emptyRpgState();
  const [callsignDraft, setCallsignDraft] = useState(rpg.callsign);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setSection("Overview");
      setSaved(false);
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
  const activeDays = heatmap.filter(cell => cell.count > 0).length;
  const projects = missions.filter((m) => m.assessment && save.projectSubmissions?.[m.id]);
  const unlockedCount = Object.keys(rpg.badges).length;

  function commitCallsign() {
    const cleaned = callsignDraft.trim().slice(0, 24) || rpg.callsign;
    setCallsignDraft(cleaned);
    setSaved(true);
    onSaveIdentity({ callsign: cleaned, avatarId: rpg.avatarId, activeTitle: rpg.activeTitle });
  }

  return (
    <dialog
      ref={dialog}
      className="rpg-dialog dossier-dialog records"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="dossier-title"
    >
      <div className="dialog-head">
        <h2 id="dossier-title">Engineer dossier</h2>
        <button type="button" className="quiet" onClick={onClose}>
          <MenuIcon name="close" />Close
        </button>
      </div>
      <div className="station-sections" role="group" aria-label="Dossier sections">
        {sections.map(({ name, icon }) => (
          <button key={name} type="button" aria-pressed={name === section}
            aria-controls={`dossier-${name}`} onClick={() => setSection(name)}>
            <MenuIcon name={icon} /> {name}
          </button>
        ))}
      </div>
      <div className="dialog-body dossier-body" id="dossier-Overview" hidden={section !== "Overview"}>
        <section className="dossier-card" style={finishStyle(rpg)} aria-label="Engineer rank">
          <div className="dossier-portrait-frame">
            <img src={avatar.src} alt={avatar.name} width={100} height={100} className="dossier-portrait" />
          </div>
          <div className="dossier-meta">
            <div className="dossier-rank-row">
              <span className="rpg-level-plate">LV {levelInfo.level}</span>
              <span className="dossier-equipped-title">{equippedTitle}</span>
            </div>
            <strong className="dossier-callsign">{rpg.callsign}</strong>
            {rank !== equippedTitle && <span>Station rank: {rank}</span>}
          </div>
          <div className="dossier-xp">
            <div className="dossier-subrank">
              <strong>{rpg.xp.toLocaleString()} XP</strong>
              <span>{levelInfo.xpIntoLevel} / {levelInfo.xpToNextLevel} to LV {levelInfo.level + 1}</span>
            </div>
            <div className="rpg-meter" aria-hidden="true">
              <span className="rpg-meter-fill" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </section>
        <dl className="dossier-stats-row">
          <div><dt>Salvage</dt><dd>{rpg.salvage.toLocaleString()}</dd></div>
          <div><dt>Shields</dt><dd>{rpg.shields}<small> / {rpg.maxShields}</small></dd></div>
          <div><dt>Clean spree</dt><dd>{rpg.spree} <small>best {rpg.bestSpree}</small></dd></div>
          <div><dt>Streak</dt><dd>{streakStatus(rpg).days}d <small>best {rpg.bestStreak}d</small></dd></div>
        </dl>
        {onLocker && (
          <div className="dossier-loadout">
            <span>{finish?.name} finish</span>
            <span>{tool?.name ?? "No tool equipped"}</span>
            <button className="quiet" onClick={onLocker}>Open locker</button>
          </div>
        )}

        <div className="dossier-activity">
          {onWeeklyGoal && <PracticeWeek rpg={rpg} onChange={onWeeklyGoal} />}
          <section className="dossier-section" aria-labelledby="dossier-heatmap-heading">
            <div className="dossier-section-head">
              <h3 id="dossier-heatmap-heading">12-week field activity</h3>
              <span className="muted">{activeDays} of 84 days active</span>
            </div>
            <div className="heatmap-grid" role="img" aria-label="84-day engineering activity heatmap">
              {heatmap.map((cell) => (
                <span key={cell.date} className={`heatmap-cell level-${cell.level}`}
                  title={`${cell.date}: ${cell.count} mission${cell.count === 1 ? "" : "s"}`} />
              ))}
            </div>
            <div className="activity-key" aria-hidden="true">
              <span>Fewer</span>
              {[0, 1, 2, 3, 4].map(level => <i key={level} className={`activity-swatch heatmap-cell level-${level}`} />)}
              <span>More</span>
            </div>
          </section>
        </div>

        <section className="dossier-section" aria-labelledby="dossier-mastery-heading">
          <div className="dossier-section-head">
            <h3 id="dossier-mastery-heading">Skill evidence</h3>
            <span className="muted">Each skill counts once, at its strongest level.</span>
          </div>
          <dl className="dossier-mastery-grid">
            {Object.entries(EVIDENCE_LABEL).map(([id, label]) => (
              <div key={id}><dt>{label}</dt><dd>{masteryCounts[id as keyof typeof masteryCounts]}</dd></div>
            ))}
          </dl>
        </section>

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
      </div>
      <div className="dialog-body dossier-body" id="dossier-Identity" hidden={section !== "Identity"}>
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
              onChange={(e) => { setSaved(false); setCallsignDraft(e.target.value); }}
            />
            <button type="submit" className="records-action" disabled={!callsignDraft.trim()}>
              {saved ? "Callsign saved" : "Save callsign"}
            </button>
          </form>

          <p className="muted">Choosing a portrait saves it with your callsign.</p>
          <PortraitPicker
            value={rpg.avatarId}
            onChange={(avatarId) => onSaveIdentity({
              callsign: callsignDraft.trim().slice(0, 24) || rpg.callsign,
              avatarId,
              activeTitle: rpg.activeTitle,
            })}
          />
        </section>
      </div>
      <div className="dialog-body dossier-body" id="dossier-Badges" hidden={section !== "Badges"}>
        <section className="dossier-section" aria-labelledby="dossier-badges-heading">
          <div className="dossier-section-head">
            <h3 id="dossier-badges-heading">
              Commendations ({unlockedCount}/{COMMENDATIONS.length})
            </h3>
            <span className="muted">Earn badges to unlock titles for your portrait.</span>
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
      <div className="dialog-body dossier-body" id="dossier-Portfolio" hidden={section !== "Portfolio"}>
        <section className="dossier-section" aria-labelledby="portfolio-heading">
          <h3 id="portfolio-heading">Project portfolio ({projects.length})</h3>
          {projects.length === 0 ? (
            <p className="muted">Pass a coding project to save your first solution here. You can read or download it later.</p>
          ) : (
            <p className="muted">Each project keeps its latest passing submission. Replaying leaves this copy intact.</p>
          )}
          {projects.map((mission) => <ProjectSubmission key={mission.id} mission={mission} save={save} />)}
        </section>
      </div>
    </dialog>
  );
}
