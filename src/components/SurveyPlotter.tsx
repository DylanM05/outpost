import { useState } from "react";
import type { TelemetryEvent } from "../python/harness";

type Stroke = [number, number, number, number, string, number];

function isStroke(line: unknown): line is Stroke {
  return Array.isArray(line) && line.length === 6 &&
    line.slice(0, 4).every(Number.isFinite) && Number.isFinite(line[5]) &&
    typeof line[4] === "string" && /^#[0-9a-f]{6}$/i.test(line[4]);
}

export function SurveyPlotter({ events }: { events: TelemetryEvent[] }) {
  const drawings = events.filter(event => event.kind === "plot" && !event.data.hidden);
  const lines = drawings.flatMap(({ data }) => Array.isArray(data.lines) ? data.lines.filter(isStroke) : []);
  const [cursor, setCursor] = useState<{ run: TelemetryEvent[]; step: number }>();
  const step = cursor?.run === events ? cursor.step : lines.length;
  const move = (to: number) => setCursor({ run: events, step: to });
  const last = lines[step - 1];
  return (
    <section className="survey-plotter" aria-label="Survey plotter">
      <header>
        <h2 className="panel-title">Survey plotter</h2>
        {lines.length > 0 && <output>{step} / {lines.length}</output>}
      </header>
      {lines.length === 0 ? (
        <p className="muted">Run a drawing check to inspect your lines here.</p>
      ) : (
        <>
          <svg viewBox="-6 -6 332 252" role="img" aria-label={last
            ? "Last line from " + last[0] + ", " + last[1] + " to " + last[2] + ", " + last[3]
            : "Empty canvas"}>
            <defs>
              <pattern id="survey-dots" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="0" cy="0" r="2.5" fill="#527477" />
              </pattern>
            </defs>
            <rect width="320" height="240" fill="url(#survey-dots)" />
            {lines.slice(0, step).map(([x1, y1, x2, y2, color, width], index) =>
              <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color}
                strokeWidth={Math.min(12, Math.max(1, width))} strokeLinecap="round" />)}
            {last && step !== lines.length && <circle cx={last[2]} cy={last[3]} r="4" fill="#ffc35b" />}
          </svg>
          <div className="plot-controls">
            <button className="quiet" disabled={step === 0} onClick={() => move(step - 1)}>Back</button>
            <input type="range" aria-label="Strokes visible" min="0" max={lines.length} value={step}
              onChange={e => move(e.currentTarget.valueAsNumber)} />
            <button className="quiet" disabled={step === lines.length} onClick={() => move(step + 1)}>Next</button>
          </div>
        </>
      )}
    </section>
  );
}
