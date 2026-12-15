import { useState } from "react";
import { placement, suggestedSupport } from "../content/placement";
import type { SupportLevel } from "../content/parse";
import { trackMeta, type TrackId } from "../content/regions";
import { SUPPORT_LABEL } from "../game/rules";

export function PlacementCheck({ track, onChoose }: { track: TrackId; onChoose(level: SupportLevel | null): void }) {
  const [answers, setAnswers] = useState(["", "", ""]);
  const [checked, setChecked] = useState(false);
  const prompts = placement[track];
  const recommendation = suggestedSupport(track, answers);
  const path = trackMeta(track).shortName;
  return (
    <details className="placement-check">
      <summary>Try three {path} questions to choose your support level</summary>
      <p>Enter the number each example {track === "sql" ? "returns" : "prints"}. This optional check only suggests how much starter code to show.</p>
      {prompts.map(({ code, answer, why }, i) => (
        <div key={code}>
          <pre><code>{code}</code></pre>
          <label>
            Answer {i + 1}
            <input type="text" inputMode="numeric" readOnly={checked} value={answers[i]}
              onChange={(e) => setAnswers(answers.map((value, j) => j === i ? e.target.value : value))}
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            />
          </label>
          {checked && <p><strong>{answers[i].trim() === answer ? "Correct." : `Answer: ${answer}.`}</strong> {why}</p>}
        </div>
      ))}
      {checked ? (
        <>
          <p role="status">Suggested starting support for {path} · {SUPPORT_LABEL[recommendation]}</p>
          <button type="button" className="quiet" onClick={() => {
            setChecked(false);
            setAnswers(["", "", ""]);
            onChoose(null);
          }}>Reset check</button>
        </>
      ) : (
        <button type="button" className="quiet" disabled={answers.some((a) => !a.trim())} onClick={() => {
          setChecked(true);
          onChoose(recommendation);
        }}>Check answers</button>
      )}
    </details>
  );
}
