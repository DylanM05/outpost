import type { SubmitFeedback } from "./feedback";
import "./feedback.css";

// Where to look after a second failed submission, plus a debugging step from the third.
export function SubmitFeedbackNote({ feedback }: { feedback: SubmitFeedback | null }) {
  if (!feedback) return null;
  const { subject, focus, cue } = feedback;
  return (
    <aside className="submit-feedback" aria-label="Where to look next">
      <p className="submit-feedback-focus">
        <strong>Where to look</strong>
        {subject && (
          <>
            {" "}Start with {subject.code ? <code>{subject.text}</code> : <q>{subject.text}</q>}.
          </>
        )}{" "}
        {focus}
      </p>
      {cue && (
        <p className="submit-feedback-cue">
          <strong>Debug step</strong> {cue}
        </p>
      )}
    </aside>
  );
}
