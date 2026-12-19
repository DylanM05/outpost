import { useId, useState } from "react";
import type { Explain } from "../content/explain";
import { explainStep, initialStep, recordFor, type ExplainEvent, type ExplainRecord, type SelfMark } from "../game/explain";
import { InlineMarkdown, Markdown } from "./Markdown";

const marks: [SelfMark, string][] = [
  ["matched", "I said that"],
  ["partly", "Partly"],
  ["missed", "I missed it"],
];

export function ExplainIt({ explain, record, firstTime, onSave }: {
  explain: Explain;
  record?: ExplainRecord;
  firstTime: boolean;
  onSave(record: ExplainRecord): void;
}) {
  const group = useId();
  const [step, setStep] = useState(() => initialStep(record));
  // Saving the answer must leave the feedback open until the player closes it.
  const [initiallyOpen] = useState(!record);
  const [showIntro] = useState(firstTime);

  function send(event: ExplainEvent) {
    const next = explainStep(step, event);
    setStep(next);
    if (next !== step && next.at === "checked") onSave(recordFor(next, new Date().toISOString()));
  }

  return (
    <details className="explain-it" open={initiallyOpen}>
      <summary>Explain it (optional)</summary>
      {showIntro && <p>Optional. Choosing the best explanation helps the idea stick. It never affects your progress.</p>}
      <fieldset aria-live="off">
        <legend><InlineMarkdown source={explain.question} /></legend>
        {step.at === "write" && (
          <>
            <label>
              In your own words (optional)
              <textarea rows={3} maxLength={2000} value={step.written} onChange={e => send({ type: "type", text: e.target.value })} />
            </label>
            <button onClick={() => send({ type: "show-choices" })}>Show choices</button>
          </>
        )}
        {step.at === "choose" && (
          <>
            {explain.options.map((option, index) => (
              <label key={index} className="explain-option">
                <input type="radio" name={group} checked={step.choice === index}
                  onChange={() => send({ type: "pick", choice: index })} />
                <InlineMarkdown source={option.text} />
              </label>
            ))}
            <button disabled={step.choice === null} onClick={() => send({ type: "check", explain })}>Check</button>
          </>
        )}
        {step.at === "checked" && (
          <>
            <strong>{step.correct ? "Right." : "Not quite."}</strong>
            {!step.correct && explain.options[step.choice] && (
              <>
                <Markdown source={explain.options[step.choice].text} />
                <Markdown source={explain.options[step.choice].whyNot} />
              </>
            )}
            <strong>Correct explanation</strong>
            <Markdown source={explain.options.find(option => option.correct)!.text} />
            <strong>Model answer</strong>
            <Markdown source={explain.model} />
            {step.written.trim() && (
              <>
                <strong>Your explanation</strong>
                <p className="explain-writing">{step.written.trim()}</p>
                <div role="group" aria-label="How closely did your explanation match?">
                  {marks.map(([mark, label]) => (
                    <button key={mark} aria-pressed={step.selfMark === mark}
                      onClick={() => send({ type: "self-mark", mark })}>{label}</button>
                  ))}
                </div>
              </>
            )}
            <button className="quiet" onClick={() => send({ type: "try-again" })}>Try again</button>
          </>
        )}
      </fieldset>
    </details>
  );
}
