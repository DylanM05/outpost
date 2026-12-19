import type { Mission } from "../content/parse";
import { shownAsRestored } from "../game/rules";
import type { SaveData } from "../game/save";
import { InlineMarkdown } from "./Markdown";

export function ExplanationReview({ missions, save, onOpen }: {
  missions: Mission[];
  save: SaveData;
  onOpen(id: string): void;
}) {
  if (!save.explanations) return null;
  const missed = missions.flatMap(mission => {
    const answer = save.explanations?.[mission.id];
    if (!mission.explain || !answer || !shownAsRestored(mission, save) ||
        save.explanationReplays?.includes(mission.id)) return [];
    if (answer.correct && answer.selfMark !== "missed" && answer.selfMark !== "partly") return [];
    return [{ mission, question: mission.explain.question, at: answer.at }];
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  if (!missed.length) return null;

  return (
    <details className="calibration">
      <summary>Explanations to revisit ({missed.length})</summary>
      <p>These questions were tricky or you marked your explanation incomplete. Try again whenever you like. Your progress stays the same.</p>
      {missed.map(({ mission, question }) => (
        <div key={mission.id}>
          <p><InlineMarkdown source={question} /></p>
          <button type="button" className="link" onClick={() => onOpen(mission.id)}>Review · {mission.title}</button>
        </div>
      ))}
    </details>
  );
}
