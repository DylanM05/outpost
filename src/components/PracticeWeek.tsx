import { practiceWeek, streakStatus } from "../game/activity";
import { localDateKey, type RpgState } from "../game/rpg";

export function PracticeWeek({ rpg, onChange }: { rpg: RpgState; onChange(days: number): void }) {
  const today = localDateKey();
  const week = practiceWeek(rpg, today);
  return (
    <section className="dossier-section" aria-labelledby="week-heading">
      <div className="dossier-section-head">
        <h3 id="week-heading">This week</h3>
        <label className="week-target">
          Weekly goal
          <select value={week.goal} onChange={(event) => onChange(Number(event.target.value))}>
            <option value={0}>Off</option>
            {week.days.map(({ label }, i) => (
              <option key={label} value={i + 1}>{i + 1} {i ? "days" : "day"}</option>
            ))}
          </select>
        </label>
      </div>
      <ol className="practice-week">
        {week.days.map(({ key, label, count }) => (
          <li key={key} aria-current={key === today ? "date" : undefined} className={count ? "active" : ""}>
            <time dateTime={key}>{label}</time>
            <strong>{key > today ? "·" : count}</strong>
            <span className="sr-only">{key > today ? "upcoming" : "completions"}</span>
          </li>
        ))}
      </ol>
      <p role="status">
        {week.achieved && <strong>Goal reached. </strong>}
        {week.active}{week.goal ? ` of ${week.goal}` : ""} active {week.goal === 1 || (!week.goal && week.active === 1) ? "day" : "days"}
        {" · "}{week.total} {week.total === 1 ? "completion" : "completions"}
      </p>
      <p className="muted">{streakStatus(rpg, today).note}</p>
    </section>
  );
}
