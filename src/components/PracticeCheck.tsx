import { useId, useRef, useState } from "react";
import type { MissionKind } from "../content/parse";
import { SKILLS } from "../content/skills";
import { InlineMarkdown, Markdown } from "./Markdown";
import { feedbackFor, type PracticeQuestion } from "./practiceQuestions";
import "./practice.css";

interface Props {
  question: PracticeQuestion;
  kind: MissionKind;
  onReturn?(): void;
  // Starting state, so static renders can show each stage.
  initialOpen?: boolean;
  initialChoice?: number;
  initialChecked?: boolean;
}

const WORK: Record<MissionKind, string> = {
  code: "draft",
  predict: "prediction",
  terminal: "terminal",
};

// Deliberately takes no save or dispatch: practising here earns nothing,
// reveals no hints and can't change the player's draft.
export function PracticeCheck({ question, kind, onReturn, initialOpen = false, initialChoice, initialChecked = false }: Props) {
  const [open, setOpen] = useState(initialOpen);
  const [choice, setChoice] = useState<number | undefined>(initialChoice);
  const [checked, setChecked] = useState(initialChecked && initialChoice !== undefined);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  const panel = `${id}-panel`;
  const name = `${id}-choice`;
  const skill = SKILLS[question.skill].name.toLowerCase();
  const work = WORK[kind];
  const result = checked && choice !== undefined ? feedbackFor(question, choice) : null;

  function close() {
    setOpen(false);
    if (onReturn) onReturn();
    else toggle.current?.focus();
  }

  return (
    <div className="practice-check">
      <p className="practice-lead">
        A few tries in? Try one quick question on {skill}. It's optional and leaves your {work} as it is.
      </p>
      <button
        ref={toggle}
        type="button"
        className="quiet"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide practice question" : "Try a practice question"}
      </button>
      <div id={panel} className="practice-panel" hidden={!open}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (choice !== undefined) setChecked(true);
          }}
        >
          <fieldset>
            <legend>
              <InlineMarkdown source={question.prompt} />
            </legend>
            {question.code && (
              <div className="practice-code" role="group" aria-label={`${question.codeLabel} example`}>
                <Markdown source={"```\n" + question.code + "\n```"} />
              </div>
            )}
            {question.options.map((option, i) => (
              <label key={option.text} className="practice-option">
                <input
                  type="radio"
                  name={name}
                  value={i}
                  checked={choice === i}
                  onChange={() => {
                    setChoice(i);
                    setChecked(false);
                  }}
                />
                <span>{option.text}</span>
              </label>
            ))}
          </fieldset>
          <button type="submit" className="quiet" disabled={choice === undefined}>
            Check answer
          </button>
        </form>
        <div role="status" aria-live="polite" className="practice-feedback">
          {result && (
            <p className={result.correct ? "practice-right" : "practice-wrong"}>
              <strong>{result.correct ? "Correct." : "Not this one."}</strong>{" "}
              <InlineMarkdown source={result.why} />
              {!result.correct && " Pick another answer to try again."}
            </p>
          )}
        </div>
        <button type="button" className="quiet" onClick={close}>
          Back to my {work}
        </button>
      </div>
    </div>
  );
}
