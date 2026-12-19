import type { ReactNode } from "react";
import type { Mission } from "../content/parse";
import { CodeEditor } from "./CodeEditor";

export function InspectPanel(props: {
  mission: Mission;
  flagged: number[];
  busy?: boolean;
  children?: ReactNode;
  feedback: string | null;
  onToggleLine(line: number): void;
  onRun(): void;
  onVerdict(flagged: number[]): void;
}) {
  const inspection = props.mission.inspection!;
  const count = inspection.faults.length;
  return (
    <section className="bench inspect-panel" aria-label="Inspection">
      <p className="inspect-banner">{inspection.stated
        ? count === 1 ? "There is exactly 1 fault in this change." : `There are exactly ${count} faults in this change.`
        : "Some changes have no faults. Flag only what's really wrong."}<br />
        Click a line number or press Space on a line to flag it. Repeat to clear it.
      </p>
      <div className="bench-head">
        <span className="file-tab">Inspect</span>
        <span className="support-note" aria-live="polite">Read only · {props.flagged.length ? "Flagged lines " + props.flagged.join(", ") : "No lines flagged"}</span>
      </div>
      <CodeEditor className="compact" docKey={`${props.mission.id}-inspect`} value={props.mission.starters.standard}
        language={props.mission.language} label={`Read-only code for ${props.mission.title}`} readOnly
        flaggedLines={props.flagged} errorLine={null} runKey={undefined} onChange={() => {}}
        onRun={props.onRun} onSubmit={() => { if (props.flagged.length) props.onVerdict(props.flagged); }} onToggleLine={props.onToggleLine} />
      <div className="controls">
        <button className="run" disabled={props.busy} onClick={props.onRun}>Run</button>
        <button className="submit" disabled={props.busy || props.flagged.length === 0} onClick={() => props.onVerdict(props.flagged)}>Submit verdict</button>
        {!inspection.stated && <button className="quiet" disabled={props.busy} onClick={() => props.onVerdict([])}>No faults</button>}
      </div>
      <div className="results" aria-live="polite">
        {props.feedback && <p className="status">{props.feedback}</p>}
        {props.children}
      </div>
    </section>
  );
}
