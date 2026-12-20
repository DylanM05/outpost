import "./records.css";
import { MenuIcon } from "./MenuIcon";
import { ExplanationReview } from "./ExplanationReview";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Mission } from "../content/parse";
import { regionMeta, TRACKS, type TrackId } from "../content/regions";
import type { SkillId } from "../content/skills";
import { NEEDS_PRACTICE, pathProgress } from "../game/projects";
import { calibrationSummary } from "../game/confidence";
import { EVIDENCE_LABEL, isUnlocked, noHelpStats, skillReport, skillSupport, SUPPORT_LABEL, type Evidence } from "../game/rules";
import type { SaveData } from "../game/save";

const sections = [
  { name: "List", label: "Skill list", icon: "list" },
  { name: "Practice", label: "Practice log", icon: "notebook" },
  { name: "Guide", label: "Evidence guide", icon: "guide" },
] as const;
type Filter = "all" | Evidence;
type TrackFilter = "all" | TrackId;

const FILTER_LABELS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "retained", label: "Retained" },
  { id: "demonstrated", label: "Demonstrated" },
  { id: "practiced", label: "Practiced" },
  { id: "recognized", label: "Recognized" },
  { id: "untried", label: "Not yet" },
];

// Shown only when adaptive support has moved this skill away from the
// starting level, so the player can see what changed.
function AdaptedLevel({ catalog, save, skill }: { catalog: Mission[]; save: SaveData; skill: SkillId }) {
  if (!save.profile || save.profile.fixedSupport) return null;
  const firstCampaign = catalog.find((m) => !m.reviewSkill && m.skills.includes(skill));
  const base =
    (firstCampaign && save.profile.trackSupport?.[regionMeta(firstCampaign.region).track]) ?? save.profile.support;
  const { level, step } = skillSupport(catalog, save, skill);
  if (!step || level === base) return null;
  return <p className="skill-support">Missions for this skill now start at {SUPPORT_LABEL[level]} support.</p>;
}

interface Props {
  open: boolean;
  missions: Mission[];
  reviews: Mission[];
  save: SaveData;
  unlockAll?: boolean;
  onClose(): void;
  onOpen(missionId: string): void;
}

export function SkillsDialog({ open, missions, reviews, save, unlockAll = false, onClose, onOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<typeof sections[number]["name"]>("List");
  const [filter, setFilter] = useState<Filter>("all");
  const [trackFilter, setTrackFilter] = useState<TrackFilter>("all");
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  function resetResults() {
    // Keep the search field in place, even below a long list of missed explanations.
    if (list.current && intro.current) {
      list.current.scrollTop = Math.min(list.current.scrollTop, intro.current.offsetHeight);
    }
  }

  function selectTrack(track: TrackFilter) {
    setTrackFilter(track);
    if (list.current) list.current.scrollTop = 0;
  }

  function selectEvidence(status: Filter) {
    setFilter(status);
    resetResults();
  }

  function openMission(id: string) {
    onOpen(id);
    onClose();
  }

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setSection("List");
      setFilter("all");
      setTrackFilter("all");
      setQuery("");
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open]);

  const catalog = useMemo(() => [...missions, ...reviews], [missions, reviews]);
  const stats = noHelpStats(save);
  const available = useMemo(() => new Set(missions
    .filter((_, index) => isUnlocked(missions, save, index, unlockAll))
    .map(mission => mission.id)), [missions, save, unlockAll]);
  const report = useMemo(() => skillReport(catalog, save), [catalog, save]);

  const tracksOf = (skill: (typeof report)[number]): TrackId[] => [
    ...new Set(skill.missions.filter((m) => !m.reviewSkill).map((m) => regionMeta(m.region).track)),
  ];

  const trackCounts = useMemo(() => {
    const c = Object.fromEntries(TRACKS.map(t => [t.id, 0])) as Record<TrackFilter, number>;
    c.all = report.length;
    for (const s of report) {
      for (const t of tracksOf(s)) c[t]++;
    }
    return c;
  }, [report]);

  const progress = useMemo(
    () => pathProgress(catalog, save, trackFilter, unlockAll),
    [catalog, save, trackFilter, unlockAll],
  );
  const trackScoped = progress.report;
  const suggested = progress.practice ?? progress.next;

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: trackScoped.length, retained: 0, demonstrated: 0, practiced: 0, recognized: 0, untried: 0 };
    for (const s of trackScoped) c[s.evidence]++;
    return c;
  }, [trackScoped]);
  const needsPractice = NEEDS_PRACTICE.reduce((sum, evidence) => sum + counts[evidence], 0);

  const inScope = trackFilter === "all" ? null : new Set(progress.scoped.map((m) => m.id));
  const calibration = calibrationSummary(inScope ? save.confidenceLog.filter((entry) => inScope.has(entry.missionId)) : save.confidenceLog);
  const trimmed = query.trim().toLowerCase();
  const visible = useMemo(() => {
    const matches = (text: string) => text.toLowerCase().includes(trimmed);
    return trackScoped.flatMap(skill => {
      if (filter !== "all" && skill.evidence !== filter) return [];
      const campaign = skill.missions.filter(m => !m.reviewSkill);
      const matching = trimmed ? campaign.filter(m => {
        const region = regionMeta(m.region);
        const act = region.act.toLowerCase();
        return matches(m.title) || matches(region.name) || act === trimmed || act.startsWith(trimmed + " ");
      }) : [];
      if (trimmed && !matching.length && !matches(skill.name) && !matches(skill.summary)) return [];
      return [{ skill, related: matching.length ? matching : campaign, filtered: matching.length > 0 }];
    });
  }, [trackScoped, filter, trimmed]);

  return (
    <dialog
      ref={dialog}
      className="skills-dialog records"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="skills-title"
    >
      <div className="dialog-head">
        <h2 id="skills-title">Skills</h2>
        <button className="quiet" onClick={onClose}>
          <MenuIcon name="close" />Close
        </button>
      </div>
      <div className="station-sections" role="group" aria-label="Skills sections">
        {sections.map(({ name, label, icon }) => (
          <button key={name} type="button" aria-pressed={name === section}
            aria-controls={`skills-${name}`} onClick={() => setSection(name)}>
            <MenuIcon name={icon} /> {label}
          </button>
        ))}
      </div>

      <div className="skills-track-filters" role="group" aria-label="Filter skills by track" hidden={section === "Guide"}>
        <button type="button" aria-pressed={trackFilter === "all"} onClick={() => selectTrack("all")}>
          All tracks <span className="filter-count">{trackCounts.all}</span>
        </button>
        {TRACKS.map(t => (
          <button key={t.id} type="button" title={t.name}
            aria-pressed={trackFilter === t.id} onClick={() => selectTrack(t.id)}>
            <img src={`/art/paths/${t.id}.svg`} alt="" width="20" height="20" />
            {t.shortName} <span className="filter-count">{trackCounts[t.id]}</span>
          </button>
        ))}
        <label>Track
          <select value={trackFilter} onChange={e => selectTrack(e.target.value as TrackFilter)}>
            <option value="all">All tracks ({trackCounts.all})</option>
            {TRACKS.map(t => <option key={t.id} value={t.id}>{t.name} ({trackCounts[t.id]})</option>)}
          </select>
        </label>
      </div>

      <div ref={list} className="dialog-body" id="skills-List" hidden={section !== "List"}>
        <div ref={intro}>
          <div className="path-progress">
            <div>
              <p>
                {progress.repairsLeft} {progress.repairsLeft === 1 ? "repair" : "repairs"} remaining · {progress.totalProjects - progress.projectsLeft}/{progress.totalProjects} projects complete
              </p>
              <p>{needsPractice} {needsPractice === 1 ? "skill needs" : "skills need"} independent practice</p>
            </div>
            {suggested && (
              <button className="records-action" onClick={() => openMission(suggested.id)}>
                {progress.practice ? "Practice" : "Continue"} · {suggested.title}
              </button>
            )}
          </div>
          <ExplanationReview missions={progress.scoped} save={save} onOpen={openMission} />
        </div>
        <div className="skills-toolbar">
          <label htmlFor="skills-search" className="sr-only">Filter skills</label>
          <input
            id="skills-search"
            className="skills-search"
            type="search"
            value={query}
            placeholder="Search skills or missions…"
            onChange={e => {
              setQuery(e.target.value);
              resetResults();
            }}
          />
          <div className="skills-filters" role="group" aria-label="Filter skills by status">
            {FILTER_LABELS.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => selectEvidence(id)}>
                {label} <span className="filter-count">{counts[id]}</span>
              </button>
            ))}
            <select aria-label="Evidence" value={filter} onChange={e => selectEvidence(e.target.value as Filter)}>
              {FILTER_LABELS.map(({ id, label }) => (
                <option key={id} value={id}>{id === "all" ? "All levels" : label} ({counts[id]})</option>
              ))}
            </select>
          </div>
          <span className="sr-only" role="status">{visible.length} {visible.length === 1 ? "skill" : "skills"}</span>
        </div>

        {visible.length === 0 ? (
          <div className="records-empty">
            <p>No skills match that filter.</p>
            <button className="quiet" onClick={() => {
              setQuery("");
              selectEvidence("all");
              selectTrack("all");
            }}>Clear filters</button>
          </div>
        ) : (
          <ul className="skill-list">
            {visible.map(({ skill, related, filtered }) => {
              const expanded = filtered && trimmed.length >= 3;
              const origin = related[0] && regionMeta(related[0].region);
              return (
                <li key={skill.id} className={`skill ${skill.evidence}`}>
                  <details key={expanded ? "matches" : "all"} open={expanded}>
                    <summary>
                      <span className="skill-title-group">
                        <span className="skill-name">{skill.name}</span>
                        {origin && <span className="act-plate">{origin.act}</span>}
                      </span>
                      <span className="evidence">{EVIDENCE_LABEL[skill.evidence]}</span>
                      <span className="skill-summary">{skill.summary}</span>
                      <span className="skill-count">
                        {related.length} {filtered && "matching "}{related.length === 1 ? "mission" : "missions"}
                      </span>
                    </summary>
                    <AdaptedLevel catalog={progress.scoped} save={save} skill={skill.id} />
                    <ul className="skill-missions">
                      {related.map(mission => (
                        <li key={mission.id}>
                          {available.has(mission.id)
                            ? <button className="link" onClick={() => openMission(mission.id)}>{mission.title}</button>
                            : <span className="muted">{mission.title} (locked)</span>}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="dialog-body" id="skills-Practice" hidden={section !== "Practice"}>
        {calibration.total > 0 ? (
          <section className="calibration" aria-labelledby="calibration-title">
            <div className="calibration-head">
              <h3 id="calibration-title">Calibration</h3>
              <span className="note">Optional self-check, never a grade</span>
            </div>
            <ul className="calibration-grid">
              {calibration.buckets.map((bucket) => (
                <li key={bucket.level} className="calibration-bucket">
                  <span className="calibration-label">{bucket.label}</span>
                  {bucket.total > 0 && <progress value={bucket.passed} max={bucket.total} aria-label={bucket.label} />}
                  <span className="calibration-stat">
                    {bucket.total === 0
                      ? "No ratings yet"
                      : `${bucket.passed} of ${bucket.total} passed (${Math.round((bucket.rate ?? 0) * 100)}%)`}
                  </span>
                </li>
              ))}
            </ul>
            {calibration.note && <p className="note">{calibration.note}</p>}
          </section>
        ) : (
          <section className="calibration">
            <h3>Calibration</h3>
            <p>When “How sure?” appears, pick a rating before you submit. You’ll see how often your predictions match your results here.</p>
          </section>
        )}
        <section className="calibration" aria-labelledby="no-help-title">
          <div className="calibration-head">
            <h3 id="no-help-title">No-help practice</h3>
            <span className="note">Across all tracks</span>
          </div>
          {stats.started > 0 ? (
            <p>No-help practice: {stats.clean} of {stats.started} missions passed cleanly ({stats.passed} passed in total).</p>
          ) : (
            <p>Select No help beside Support and try a mission to record your first attempt.</p>
          )}
          {save.blindHistory?.slice(-5).reverse().map((entry, i) => (
            <p className="note" key={i}>
              {regionMeta(entry.region).name}, {new Date(entry.endedAt).toLocaleDateString()}: {entry.clean}/{entry.total} clean
            </p>
          ))}
        </section>
      </div>
      <div className="dialog-body" id="skills-Guide" hidden={section !== "Guide"}>
        <h3>How you build evidence</h3>
        <p>Choose a track to see the strongest evidence you’ve shown for each skill on that path.</p>
        <dl className="evidence-guide">
          <div><dt>Not yet</dt><dd>Complete a mission that uses this skill to record your first evidence.</dd></div>
          <div><dt>Recognized</dt><dd>You predicted what a related program prints. For Reading code itself, an unaided prediction demonstrates the skill.</dd></div>
          <div><dt>Practiced</dt><dd>You wrote or fixed related code with help, used Guided support, or inspected a change.</dd></div>
          <div><dt>Demonstrated</dt><dd>You wrote a solution yourself without hints at Standard or Challenge support, or solved a terminal mission without hints at any support level.</dd></div>
          <div><dt>Retained</dt><dd>You passed an independent review at least a week later.</dd></div>
        </dl>
      </div>
    </dialog>
  );
}
