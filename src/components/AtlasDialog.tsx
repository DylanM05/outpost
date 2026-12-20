import { useEffect, useMemo, useRef, useState } from "react";
import { ProjectPlan } from "./ProjectPlan";
import { MenuIcon } from "./MenuIcon";
import { Markdown } from "./Markdown";
import { bossForRegion } from "../content/bosses";
import { FrontierMap } from "./FrontierMap";
import { systemsIn } from "../content";
import type { Mission } from "../content/parse";
import { REGIONS, regionMeta, TRACKS, trackOfRegion, type TrackId } from "../content/regions";
import { JOB_READY_ROUTE, isOnRoute, SIDE_TRIP_NOTE } from "../content/route";
import { SKILLS } from "../content/skills";
import { isRestored, isUnlocked, regionEntry, systemProgress, type SystemState } from "../game/rules";
import { downloadFile, type SaveData } from "../game/save";

import "./atlas.css";

const atlasViews = { map: "Map", list: "List", projects: "Projects" };
type AtlasView = keyof typeof atlasViews;

interface Props {
  open: boolean;
  currentRegion: string;
  currentMissionId: string;
  missions: Mission[];
  save: SaveData;
  unlockAll?: boolean;
  onClose(): void;
  onOpen(missionId: string): void;
}

export function searchAtlas(missions: Mission[], save: SaveData, query: string, notebook: boolean, unlockAll: boolean) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed && !notebook) return [];
  const tokens = trimmed.split(/\s+/);
  const matches: { mission: Mission; index: number; unlocked: boolean; done: boolean }[] = [];
  for (let i = 0; i < missions.length; i++) {
    const m = missions[i];
    const note = save.notebook?.[m.id];
    if (notebook && !note) continue;
    const meta = regionMeta(m.region);
    const haystack = [
      m.title,
      m.id,
      meta.track,
      note?.text ?? "",
      m.system,
      meta.act,
      meta.name,
      meta.summary,
      ...m.skills.map((s) => SKILLS[s]?.name ?? s),
    ]
      .join(" ")
      .toLowerCase();
    if (tokens.every((t) => haystack.includes(t))) {
      matches.push({
        mission: m,
        index: i,
        unlocked: isUnlocked(missions, save, i, unlockAll),
        done: isRestored(save, m.id),
      });
    }
  }
  const rank = (mission: Mission) => {
    const title = mission.title.toLowerCase();
    if (trimmed && (title === trimmed || mission.id === trimmed)) return 4;
    if (notebook && save.notebook?.[mission.id]?.pinned) return 3;
    if (!trimmed) return 0;
    if (title.startsWith(trimmed)) return 2;
    return title.includes(trimmed) ? 1 : 0;
  };
  matches.sort((a, b) => rank(b.mission) - rank(a.mission));
  return notebook ? matches : matches.slice(0, 60);
}

function regionState(missions: Mission[], regionId: string, save: SaveData, unlockAll: boolean): {
  state: SystemState;
  systemsOnline: number;
  systemsTotal: number;
  missionsDone: number;
  missionsTotal: number;
  entry: Mission | null;
} {
  const systems = systemsIn(regionId);
  const inRegion = missions.filter((m) => m.region === regionId);
  const systemsOnline = systems.filter((s) => systemProgress(missions, s, save, unlockAll).state === "online").length;
  const missionsDone = inRegion.filter((m) => isRestored(save, m.id)).length;
  const entry = regionEntry(missions, regionId, save, unlockAll);
  const state: SystemState =
    systemsOnline === systems.length && systems.length > 0
      ? "online"
      : missionsDone > 0
        ? "underway"
        : entry
          ? "ready"
          : "locked";
  return {
    state,
    systemsOnline,
    systemsTotal: systems.length,
    missionsDone,
    missionsTotal: inRegion.length,
    entry,
  };
}

function kindBadge(mission: Mission): string | null {
  if (mission.assessment) return "Finale";
  if (mission.kind === "predict") return "Predict";
  if (mission.kind === "terminal") return "Terminal";
  return null;
}

export function AtlasDialog({ open, currentRegion, currentMissionId, missions, save, unlockAll = false, onClose, onOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(() => trackOfRegion(currentRegion));
  const [selectedRegion, setSelectedRegion] = useState(currentRegion);
  const [viewMode, setViewMode] = useState<AtlasView>("map");
  const [showDetail, setShowDetail] = useState(false);
  const [notebook, setNotebook] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open) {
      setSelectedTrack(trackOfRegion(currentRegion));
      setSelectedRegion(currentRegion);
      setShowDetail(false);
      setQuery("");
      setNotebook(false);
      if (!element.open) element.showModal();
      if (window.matchMedia("(pointer: fine)").matches) {
        const frame = window.requestAnimationFrame(() => searchInput.current?.focus());
        return () => window.cancelAnimationFrame(frame);
      }
    } else if (element.open) {
      element.close();
    }
  }, [open, currentRegion]);

  const regionStats = useMemo(
    () =>
      REGIONS.map((region, index) => ({
        region,
        index,
        ...regionState(missions, region.id, save, unlockAll),
      })),
    [missions, save, unlockAll],
  );

  const visibleRegionStats = useMemo(
    () => regionStats.filter((r) => r.region.track === selectedTrack),
    [regionStats, selectedTrack],
  );

  const selectTrack = (track: TrackId) => {
    setShowDetail(false);
    setSelectedTrack(track);
    const inTrack = regionStats.filter((r) => r.region.track === track);
    const currentInTrack = inTrack.find((r) => r.region.id === currentRegion);
    const firstActive = inTrack.find((r) => r.state === "underway") ?? inTrack.find((r) => r.state === "ready");
    setSelectedRegion((currentInTrack ?? firstActive ?? inTrack[0])?.region.id ?? currentRegion);
  };

  const totalDone = useMemo(() => missions.filter((m) => isRestored(save, m.id)).length, [missions, save]);
  const regionsOnline = regionStats.filter((r) => r.state === "online").length;

  const trimmed = query.trim().toLowerCase();
  const searchMatches = useMemo(
    () => searchAtlas(missions, save, trimmed, notebook, unlockAll),
    [trimmed, notebook, missions, save, unlockAll],
  );

  const browsing = !trimmed && !notebook;
  const notebookCount = Object.keys(save.notebook ?? {}).length;

  const results = useRef<HTMLDivElement>(null);
  useEffect(() => {
    results.current?.scrollTo(0, 0);
  }, [trimmed, notebook]);

  useEffect(() => {
    if (!open || !browsing || showDetail) return;
    const selected = dialog.current?.querySelector(".atlas-region-btn.selected, .frontier-node.selected");
    selected?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open, selectedRegion, viewMode, browsing, showDetail]);

  const showRegion = (id: string, jump = false) => {
    setSelectedRegion(id);
    if (!jump && !window.matchMedia("(max-width: 960px)").matches) return;
    setShowDetail(true);
    window.requestAnimationFrame(() => {
      dialog.current?.querySelector<HTMLElement>(".atlas-detail")?.focus({ preventScroll: true });
    });
  };

  const backToRegions = () => {
    setShowDetail(false);
    window.requestAnimationFrame(() => {
      dialog.current?.querySelector<HTMLElement>(".frontier-node.selected, .atlas-region-btn.selected")?.focus();
    });
  };

  const defeatedRegions = useMemo(() => {
    const defeated = new Set(save.rpg?.bossesDefeated ?? []);
    if (defeated.size === 0) return [];
    return missions.filter((m) => m.assessment && defeated.has(m.id)).map((m) => m.region);
  }, [missions, save.rpg?.bossesDefeated]);

  const activeEntry =
    visibleRegionStats.find((r) => r.region.id === selectedRegion) ?? visibleRegionStats[0] ?? regionStats[0];
  const activeSystems = systemsIn(activeEntry.region.id);
  const crisis = bossForRegion(activeEntry.region.id);
  const latestRepair = useMemo(() => {
    let latest: Mission | undefined;
    let latestTime = -Infinity;
    for (const mission of missions) {
      if (mission.region !== activeEntry.region.id) continue;
      const completion = save.completions[mission.id]?.find((entry) => !entry.viaAssessment);
      if (!completion) continue;
      if (mission.assessment && activeEntry.state === "online") return mission;
      const time = Date.parse(completion.at);
      if (time > latestTime) {
        latestTime = time;
        latest = mission;
      }
    }
    return latest;
  }, [activeEntry, missions, save.completions]);
  const trackIdx = visibleRegionStats.findIndex((r) => r.region.id === activeEntry.region.id);
  const routeNote = JOB_READY_ROUTE.find(stop => stop.region === activeEntry.region.id)?.why ?? SIDE_TRIP_NOTE[activeEntry.region.id];
  const previousRegion = visibleRegionStats.slice(0, trackIdx).findLast(entry => !entry.region.sideProject)?.region;

  const jumpTo = (missionId: string) => {
    onOpen(missionId);
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      className="atlas-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      aria-labelledby="atlas-title"
    >
      <div className="dialog-head atlas-head">
        <div>
          <h2 id="atlas-title">Station atlas</h2>
          <p className="atlas-summary">
            {totalDone} of {missions.length} repairs complete, {regionsOnline} of {REGIONS.length} regions online
          </p>
        </div>
        <button className="quiet" onClick={onClose}>
          <MenuIcon name="close" />Close
        </button>
      </div>

      <div className="atlas-search-bar">
        <div className="atlas-view-toggle" role="group" aria-label="Atlas view mode">
          {(Object.keys(atlasViews) as AtlasView[]).map((mode) => (
            <button key={mode} type="button" aria-pressed={browsing && viewMode === mode}
              onClick={() => {
                setQuery("");
                setNotebook(false);
                setViewMode(mode);
                setShowDetail(false);
              }}>
              <MenuIcon name={mode} />
              <span>{atlasViews[mode]}</span>
            </button>
          ))}
        </div>
        <label htmlFor="atlas-search" className="sr-only">
          {notebook ? "Search pins and notes" : "Search missions, systems, regions, skills or notes"}
        </label>
        <div className="atlas-query">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="10" cy="10" r="7" /><path d="M15 15l6 6" />
          </svg>
          <input
            ref={searchInput}
            id="atlas-search"
            type="search"
            value={query}
            placeholder={notebook ? "Find a note…" : "Search atlas…"}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && trimmed) {
                const firstUnlocked = searchMatches.find((m) => m.unlocked);
                if (firstUnlocked) {
                  e.preventDefault();
                  jumpTo(firstUnlocked.mission.id);
                }
              }
            }}
          />
        </div>
        <button
          type="button"
          className="atlas-notebook"
          aria-pressed={notebook}
          onClick={() => setNotebook(!notebook)}
        >
          <MenuIcon name="notebook" />
          <span>Notebook ({notebookCount})</span>
        </button>
      </div>

      {browsing && (
        <div className="atlas-nav-bar">
          <div className="atlas-tracks" role="tablist" aria-label="Learning paths">
            {TRACKS.map((track, index) => {
              const stats = regionStats.filter((r) => r.region.track === track.id);
              const doneCount = stats.filter((r) => r.state === "online").length;
              const active = track.id === selectedTrack;
              return (
                <button
                  key={track.id}
                  type="button"
                  role="tab"
                  id={`atlas-track-${track.id}`}
                  aria-selected={active}
                  aria-controls="atlas-track-panel"
                  tabIndex={active ? 0 : -1}
                  onKeyDown={(event) => {
                    const count = TRACKS.length;
                    const next = {
                      ArrowRight: (index + 1) % count,
                      ArrowLeft: (index + count - 1) % count,
                      Home: 0,
                      End: count - 1,
                    }[event.key];
                    if (next === undefined) return;
                    event.preventDefault();
                    selectTrack(TRACKS[next].id);
                    dialog.current?.querySelector<HTMLElement>(`#atlas-track-${TRACKS[next].id}`)?.focus();
                  }}
                  aria-label={`${track.name} ${doneCount}/${stats.length} ${stats.length === 1 ? "act" : "acts"}`}
                  className={`atlas-track-tab${active ? " active" : ""}`}
                  onClick={() => selectTrack(track.id)}
                >
                  <span className="atlas-track-name">{track.name}</span>
                  <span className="atlas-track-short">{track.shortName}</span>
                  <span className="atlas-track-count">
                    {doneCount}/{stats.length} {stats.length === 1 ? "act" : "acts"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!browsing ? (
        <div className="atlas-results" ref={results}>
          <div className="atlas-results-head">
            <button className="quiet atlas-back" onClick={() => {
              setQuery("");
              setNotebook(false);
              if (window.matchMedia("(pointer: fine)").matches) searchInput.current?.focus();
              else window.requestAnimationFrame(() => {
                dialog.current?.querySelector<HTMLElement>(".atlas-view-toggle [aria-pressed=true]")?.focus();
              });
            }}>
              <MenuIcon name="back" /> Back to atlas
            </button>
            <span className="atlas-search-count" role="status">
              {!notebook && searchMatches.length === 60 ? "60+ matches" :
                `${searchMatches.length} ${searchMatches.length === 1 ? "match" : "matches"}`}
            </span>
            {notebook && searchMatches.length > 0 && (
              <button className="quiet notebook-export" onClick={() => {
                const entries = searchMatches.map(({ mission }) => {
                  const note = save.notebook?.[mission.id];
                  const meta = regionMeta(mission.region);
                  return [
                    `${meta.act} · ${meta.name} / ${mission.system}`,
                    `${note?.pinned ? "[Pinned] " : ""}${mission.title}`,
                    note?.text,
                  ].filter(Boolean).join("\n");
                });
                downloadFile(entries.join("\n\n") + "\n", "outpost-notebook.txt");
              }}>
                {trimmed ? "Download matching entries" : "Download notebook"} (.txt)
              </button>
            )}
          </div>
          {searchMatches.length === 0 ? (
            <div className="atlas-empty">
              <h3>{notebook && !trimmed ? "Your notebook is empty" : "No matches"}</h3>
              <p>
                {notebook && !trimmed ? "Pin a repair or write a note in its briefing. It will appear here." :
                  notebook ? "No saved repairs match this search." : `No missions match "${query.trim()}". Try a region name or skill.`}
              </p>
            </div>
          ) : (
            <ul className="atlas-result-list">
              {searchMatches.map(({ mission, unlocked, done }) => {
                const meta = regionMeta(mission.region);
                const note = save.notebook?.[mission.id];
                const badge = kindBadge(mission);
                const current = mission.id === currentMissionId;
                return (
                  <li key={mission.id}>
                    <button
                      className={`atlas-result-row${current ? " current" : ""}`}
                      disabled={!unlocked}
                      onClick={() => unlocked && jumpTo(mission.id)}
                    >
                      <MenuIcon name={done ? "done" : unlocked ? "open" : "locked"} />
                      {done && <span className="sr-only">Completed</span>}
                      <span className="atlas-result-main">
                        <span className="atlas-result-title">{note?.pinned && <span className="tag">Pinned</span>} {mission.title}</span>
                        {note?.text && <span className="atlas-note">{note.text}</span>}
                        <span className="atlas-result-meta">
                          <span className="act-plate">{meta.act}</span>
                          <span>{meta.name}</span>
                          <span className="atlas-sep" aria-hidden="true">/</span>
                          <span>{mission.system}</span>
                        </span>
                      </span>
                      <span className="atlas-result-tags">
                        {badge && <span className="tag">{badge}</span>}
                        {current && <span className="tag current-tag">Here</span>}
                        {!unlocked && <span className="tag">Locked</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div id="atlas-track-panel" role="tabpanel" aria-labelledby={`atlas-track-${selectedTrack}`}
          className={`atlas-grid ${viewMode}-mode${showDetail ? " show-detail" : ""}`}>
          <button className="atlas-jump" onClick={() => showRegion(activeEntry.region.id, true)}>
            <span>{activeEntry.region.act} · {activeEntry.region.name}</span>
            <strong>{viewMode === "projects" ? "View project" : "View repairs"} <MenuIcon name="next" /></strong>
          </button>
          {viewMode === "map" ? (
            <div className="atlas-chart">
              <FrontierMap
                track={selectedTrack}
                regions={visibleRegionStats}
                selectedRegion={activeEntry.region.id}
                currentRegion={currentRegion}
                bossesDefeated={defeatedRegions}
                onSelectRegion={showRegion}
              />
            </div>
          ) : (
            <nav className="atlas-regions" aria-label="Regions">
              {visibleRegionStats.map(({ region, state, systemsOnline, systemsTotal }) => {
                const selected = region.id === activeEntry.region.id;
                const isCurrent = region.id === currentRegion;
                return (
                  <button
                    key={region.id}
                    className={`atlas-region-btn ${state}${selected ? " selected" : ""}`}
                    aria-pressed={selected}
                    onClick={() => showRegion(region.id)}
                  >
                    <MenuIcon name={state === "online" ? "done" : state === "locked" ? "locked" : "open"} />
                    <span className="atlas-region-text">
                      <span className="atlas-region-top">
                        <span className="act-plate">{region.act}</span>
                        <span className="tag route-tag">{isOnRoute(region.id) ? "Main road" : "Side trip"}</span>
                        {isCurrent && <span className="tag current-tag">Here</span>}
                      </span>
                      <span className="atlas-region-name">{region.name}</span>
                      <span className="atlas-region-sub">{region.summary}</span>
                    </span>
                    <span className="atlas-region-count">
                      {systemsOnline}/{systemsTotal}<span className="sr-only"> systems online</span>
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          <section key={`${viewMode}-${activeEntry.region.id}`} tabIndex={-1} className="atlas-detail"
            aria-label={`${activeEntry.region.name} ${viewMode === "projects" ? "project" : "repairs"}`}>
            <button className="quiet atlas-back-map" onClick={backToRegions}>
              <MenuIcon name="back" /> Back to {viewMode === "map" ? "map" : "regions"}
            </button>
            {viewMode === "projects" ? (
              <ProjectPlan
                missions={missions}
                region={activeEntry.region.id}
                save={save}
                unlockAll={unlockAll}
                onOpen={jumpTo}
              />
            ) : (
              <>
                <header className="atlas-detail-head">
                  <div>
                    <div className="atlas-detail-title-row">
                      <span className="act-plate">{activeEntry.region.act}</span>
                      <span className="tag route-tag">{isOnRoute(activeEntry.region.id) ? "Main road" : "Side trip"}</span>
                    </div>
                    <h3 id="atlas-region-heading">{activeEntry.region.name}</h3>
                    <p className="atlas-detail-summary">{activeEntry.region.summary}</p>
                  </div>
                  <div className="atlas-progress-block">
                    <progress className="atlas-meter" aria-label="Repairs complete" max={activeEntry.missionsTotal || 1} value={activeEntry.missionsDone} />
                    <p className="atlas-detail-progress">
                      {activeEntry.systemsOnline} of {activeEntry.systemsTotal} systems online, {activeEntry.missionsDone} of{" "}
                      {activeEntry.missionsTotal} repairs done
                    </p>
                  </div>
                  {activeEntry.entry ? (
                    <button className="primary" onClick={() => jumpTo(activeEntry.entry!.id)}>
                      {activeEntry.region.id === currentRegion
                        ? "Resume region"
                        : activeEntry.missionsDone > 0
                          ? "Continue region"
                          : "Open region"}
                    </button>
                  ) : (
                    <p className="atlas-locked-note">
                      Opens after {previousRegion?.name ?? "the previous region"} is online.
                    </p>
                  )}
                  {routeNote && <p className="atlas-route-note">{routeNote}</p>}
                </header>

                <section className={`station-report ${activeEntry.state}`} aria-label="Station report">
                  <img src={crisis.emblemSrc} alt="" width={48} height={48} />
                  <div>
                    <strong>
                      {activeEntry.state === "online" ? `Region online · ${activeEntry.region.name}`
                        : latestRepair ? `Last repair · ${latestRepair.title}` : crisis.title}
                    </strong>
                    {latestRepair ? <Markdown source={latestRepair.restored} /> : <p>{crisis.subtitle}</p>}
                  </div>
                </section>

                <ol className="atlas-systems">
                  {activeSystems.map((system, idx) => {
                    const progress = systemProgress(missions, system, save, unlockAll);
                    return (
                      <li key={system.name} className={`atlas-system ${progress.state}`}>
                        <div className="atlas-system-head">
                          <span className="atlas-system-num">{idx + 1}</span>
                          <span className="atlas-system-name">{system.name}</span>
                          <span className="atlas-system-count">
                            {progress.done}/{progress.total}
                          </span>
                        </div>
                        <ol className="atlas-missions">
                          {system.missions.map((mission) => {
                            const globalIdx = missions.indexOf(mission);
                            const done = isRestored(save, mission.id);
                            const unlocked = isUnlocked(missions, save, globalIdx, unlockAll);
                            const current = mission.id === currentMissionId;
                            const badge = kindBadge(mission);
                            return (
                              <li key={mission.id} className={`atlas-mission${done ? " done" : unlocked ? " open" : " locked"}${current ? " current" : ""}`}>
                                {unlocked ? (
                                  <button className="atlas-mission-btn" onClick={() => jumpTo(mission.id)}>
                                    <MenuIcon name={done ? "done" : "open"} />
                                    {done && <span className="sr-only">Completed</span>}
                                    <span className="atlas-mission-title">{mission.title}</span>
                                    {badge && <span className="tag">{badge}</span>}
                                    {current && <span className="tag current-tag">Here</span>}
                                  </button>
                                ) : (
                                  <span className="atlas-mission-locked">
                                    <MenuIcon name="locked" />
                                    <span className="sr-only">Locked</span>
                                    <span className="atlas-mission-title">{mission.title}</span>
                                    {badge && <span className="tag">{badge}</span>}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </section>
        </div>
      )}
    </dialog>
  );
}
