import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Region, TrackId } from "../content/regions";
import { isOnRoute } from "../content/route";
import type { SystemState } from "../game/rules";

export interface FrontierMapRegion {
  region: Region;
  state: SystemState;
  systemsOnline: number;
  systemsTotal: number;
}

export interface FrontierMapProps {
  track: TrackId;
  regions: FrontierMapRegion[];
  selectedRegion: string;
  currentRegion: string;
  bossesDefeated: string[];
  onSelectRegion(regionId: string): void;
}

interface NodeCoord {
  x: number;
  y: number;
}

function layoutNodes(track: TrackId, count: number, columns: number): NodeCoord[] {
  if (count <= 1) return [{ x: 50, y: 48 }];
  // Short tracks climb the ridge. Stagger their longer labels on narrow maps.
  if (track !== "python" && count <= 5) {
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      return columns < 5 ? { x: 27 + t * 46, y: 86 - t * 72 } : { x: 14 + t * 72, y: 75 - t * 50 };
    });
  }

  const cols = Math.min(columns, count);
  const rows = Math.ceil(count / cols);
  const coords: NodeCoord[] = [];
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / cols);
    const colInRow = i % cols;
    const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow;
    // Each node sits at the centre of its own cell. Use the exact same
    // coordinates for the route lines so they stay joined when the map wraps.
    coords.push({ x: ((col + 0.5) / cols) * 100, y: ((row + 0.5) / rows) * 100 });
  }
  return coords;
}

export function FrontierMap({
  track,
  regions,
  selectedRegion,
  currentRegion,
  bossesDefeated,
  onSelectRegion,
}: FrontierMapProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const station = regions.find(({ region }) => region.id === preview)
    ?? regions.find(({ region }) => region.id === selectedRegion);
  const map = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(6);
  useLayoutEffect(() => {
    const element = map.current;
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width > 0) setColumns(Math.max(3, Math.min(6, Math.floor(contentRect.width / 110))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // The active region may move several rows when the container changes width.
  useLayoutEffect(() => {
    map.current?.querySelector(".frontier-node.selected")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [columns]);
  const coords = layoutNodes(track, regions.length, columns);
  const defeatedSet = new Set(bossesDefeated);
  const online = regions.reduce((sum, entry) => sum + entry.systemsOnline, 0);
  const total = regions.reduce((sum, entry) => sum + entry.systemsTotal, 0);
  const power = online / Math.max(1, total);

  return (
    <div
      ref={map}
      className={`frontier-map track-${track}${columns < 5 ? " narrow" : ""}`}
      style={{ "--map-rows": Math.ceil(regions.length / columns), "--map-cols": columns } as CSSProperties}
      role="region"
      aria-label="Kestrel Ridge visual station map"
    >
      <img
        src="/art/map-terrain.webp"
        alt=""
        width={960}
        height={600}
        className="frontier-map-terrain"
        style={{ filter: `brightness(${0.82 + power * 0.28}) saturate(${0.86 + power * 0.34})` }}
        aria-hidden="true"
      />
      <svg
        className="frontier-map-routes"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {coords.slice(1).map((pt, idx) => {
          const prev = coords[idx];
          const entry = regions[idx + 1];
          const edgeOnline = regions[idx].state === "online";
          return (
            <line
              key={entry.region.id}
              x1={prev.x}
              y1={prev.y}
              x2={pt.x}
              y2={pt.y}
              className={edgeOnline ? "frontier-edge active" : "frontier-edge"}
            />
          );
        })}
      </svg>
      <div className="frontier-nodes" role="list" aria-label="Acts in selected track">
        {regions.map(({ region, state, systemsOnline, systemsTotal }, idx) => {
          const pos = coords[idx];
          const selected = region.id === selectedRegion;
          const isCurrent = region.id === currentRegion;
          const route = isOnRoute(region.id) ? "Main road" : "Side trip";
          const bossCleared = defeatedSet.has(region.id);
          return (
            <div
              key={region.id}
              role="listitem"
              className="frontier-pin"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            >
              <button
                type="button"
                className={`frontier-node ${state}${selected ? " selected" : ""}${isCurrent ? " current" : ""}${bossCleared ? " boss-cleared" : ""}`}
                aria-pressed={selected}
                aria-current={isCurrent ? "location" : undefined}
                data-road={isOnRoute(region.id) ? "main" : "side"}
                aria-label={`${region.act} · ${region.name}, ${route}, ${state}, ${systemsOnline} of ${systemsTotal} systems online${bossCleared ? ", crisis contained" : ""}${isCurrent ? ", current region" : ""}`}
                title={`${region.act} — ${region.name} · ${route}: ${region.summary}`}
                onPointerEnter={() => setPreview(region.id)}
                onPointerLeave={() => setPreview(null)}
                onFocus={() => setPreview(region.id)}
                onBlur={() => setPreview(null)}
                onClick={() => onSelectRegion(region.id)}
              >
                <span className="frontier-power" aria-hidden="true">
                  <span style={{ width: `${100 * systemsOnline / Math.max(1, systemsTotal)}%` }} />
                </span>
                <span className="frontier-node-act">
                  {region.act}
                </span>
                <span className="frontier-node-name">{region.name}</span>
                <span className="frontier-node-count">
                  {systemsOnline}/{systemsTotal}
                </span>
                {bossCleared && <span className="frontier-boss-pip" title="Crisis Boss contained" aria-hidden="true" />}
              </button>
            </div>
          );
        })}
      </div>
      {station && (
        <div className="frontier-readout" aria-hidden="true">
          <strong>{station.region.act} · {station.region.name}</strong>
          <span>{isOnRoute(station.region.id) ? "Main road" : "Side trip"}</span>
          <span>{station.systemsOnline}/{station.systemsTotal} online</span>
        </div>
      )}
    </div>
  );
}
