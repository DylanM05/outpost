import type { Language, Mission } from "../content/parse";
import { regionMeta } from "../content/regions";
import { isIndependent } from "../game/rules";
import { downloadFile, type SaveData } from "../game/save";

const extensions: Record<Language, string> = {
  python: "py", javascript: "js", typescript: "ts", sql: "sql", go: "go", c: "c",
};

export function ProjectSubmission({ mission, save }: { mission: Mission; save: SaveData }) {
  const submission = save.projectSubmissions?.[mission.id];
  if (!submission) return <p>Submit a passing solution again to save a copy in your portfolio.</p>;
  const completion = save.completions[mission.id]?.findLast((entry) => entry.at === submission.at && !entry.viaAssessment);
  if (!completion) return null;
  const filename = `${mission.id}.${extensions[mission.language]}`;
  return (
    <details className="project-submission">
      <summary>{regionMeta(mission.region).act} · {mission.title}</summary>
      <p>
        <time dateTime={submission.at}>{new Date(submission.at).toLocaleDateString()}</time>
        {" · "}{isIndependent(completion) ? "Independent" : "With assistance"}
        {" · "}{completion.submits} {completion.submits === 1 ? "submit" : "submits"}
      </p>
      <pre tabIndex={0}><code>{submission.code}</code></pre>
      <button className="quiet" onClick={() => downloadFile(submission.code, filename)}>Download {filename}</button>
    </details>
  );
}
