import { shoreProgram } from "../go/shore";
import { localForecastProject } from "../go/project";
import { localCProject } from "../c/project";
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
      {mission.id === "tide-survey" && (
        <details>
          <summary>Run the field guide locally</summary>
          <p>Explore three sites with your own commands. This edition runs a temporary HTTPS service on your computer and uses Go’s standard library.</p>
          <button className="quiet" onClick={() => downloadFile(shoreProgram(submission.code, "desktop"), "shore.go")}>
            Download field guide
          </button>
          <p>With Go installed, run this command in the download folder.</p>
          <pre tabIndex={0}><code>go run shore.go</code></pre>
          <p>Type list, then inspect limpet. Use help for all commands and quit to end the survey.</p>
        </details>
      )}
      {mission.id === "coast-forecast" && (
        <details>
          <summary>Try your client over HTTPS</summary>
          <p>Run your code against a temporary server on your computer. The download includes four practice responses and uses only the Go standard library.</p>
          <button className="quiet" onClick={() => downloadFile(localForecastProject(submission.code), "coast-forecast-practice.go")}>
            Download HTTPS exercise
          </button>
          <p>With Go installed, open a terminal in your download folder and run</p>
          <pre tabIndex={0}><code>go run coast-forecast-practice.go</code></pre>
          <p>Look for four passes. Change one response in the file and run it again to see how your client reacts.</p>
        </details>
      )}
      {mission.language === "c" && (
        <details>
          <summary>Build and test locally</summary>
          <p>Download your code with a main function and the visible checks. Open a terminal in the download folder with Clang or GCC installed.</p>
          <button className="quiet" onClick={() => downloadFile(localCProject(mission, submission.code), `${mission.id}-practice.c`)}>
            Download practice program
          </button>
          <pre tabIndex={0}><code>{`cc -std=c17 -g ${mission.id}-practice.c -o ${mission.id}-practice\n./${mission.id}-practice`}</code></pre>
          <p>Change a return value in your implementation and rebuild. Find the failing check, undo the change and run both commands again. Local runs leave your saved project untouched.</p>
        </details>
      )}
      <button className="quiet" onClick={() => downloadFile(submission.code, filename)}>Download {filename}</button>
    </details>
  );
}
