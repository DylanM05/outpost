import { reviewMissions } from "../content";
import { bossForRegion } from "../content/bosses";
import { regionMeta } from "../content/regions";
import { projectPlan } from "../game/projects";
import { EVIDENCE_LABEL } from "../game/rules";
import { ProjectSubmission } from "./ProjectSubmission";
import { Markdown } from "./Markdown";

type Props = Omit<Parameters<typeof projectPlan>[0], "reviews"> & { onOpen(id: string): void };

export function ProjectPlan({ onOpen, ...options }: Props) {
  const plan = projectPlan({ ...options, reviews: reviewMissions });
  if (!plan) return <p className="atlas-empty">This act has no final project.</p>;
  const { project, skills, proven, completed, unlocked, next, remaining } = plan;
  const boss = bossForRegion(project.region);
  const region = regionMeta(project.region);
  return (
    <section className="project-plan" aria-labelledby="project-title">
      <header>
        <img src={boss.emblemSrc} alt="" width={64} height={64} />
        <div>
          <span className="act-plate">{region.act} · {region.name}</span>
          <h3 id="project-title">{project.title}</h3>
        </div>
      </header>
      <details className="project-spec">
        <summary>Read the project requirements</summary>
        <Markdown source={project.objective} />
      </details>
      {unlocked ? (
        <button className="primary" onClick={() => onOpen(project.id)}>
          {completed ? "Review project" : project.id in options.save.drafts ? "Resume project" : "Start project"}
        </button>
      ) : next && (
        <div className="project-route">
          <p>{remaining} {remaining === 1 ? "repair" : "repairs"} left on the path to this project.</p>
          <button className="primary" onClick={() => onOpen(next.id)}>Next repair · {next.title}</button>
        </div>
      )}
      {completed && project.kind === "code" && (
        <ProjectSubmission mission={project} save={options.save} />
      )}
      <h4>Project skills · {proven} of {skills.length} demonstrated or retained</h4>
      <progress className="atlas-meter" aria-label="Project skills demonstrated or retained" max={skills.length || 1} value={proven} />
      <details className="project-guide">
        <summary>How to demonstrate a skill</summary>
        <p className="muted">To demonstrate a skill, write the code for a repair yourself without hints or the reference solution at Standard or Challenge, or solve a terminal mission without hints. Predicting output counts as recognition, except for Reading code, and inspecting a change counts as practice.</p>
      </details>
      {skills.some(skill => !skill.practice) && (
        <p className="muted">Practice links appear when you unlock a related repair.</p>
      )}
      <ul className="project-skills">
        {skills.map(({ id, name, evidence, practice }) => (
          <li key={id}>
            <div>
              <strong>{name}</strong>
              <span className={`project-evidence ${evidence}`}>{EVIDENCE_LABEL[evidence]}</span>
            </div>
            {practice && (
              <button className="quiet" onClick={() => onOpen(practice.id)}>Practice · {practice.title}</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
