import { bossForRegion } from "../content/bosses";
import { bossIntegrityPct } from "../game/rpg";
import type { RunRecord } from "./Bench";

export interface CrisisBossCardProps {
  regionId: string;
  missionId: string;
  run: RunRecord | null;
  restored: boolean;
  quiet?: boolean;
}

export function CrisisBossCard({
  regionId,
  missionId,
  run,
  restored,
  quiet = false,
}: CrisisBossCardProps) {
  if (quiet) return null;
  const boss = bossForRegion(regionId);
  if (!boss) return null;

  let totalChecks = 0;
  let passedChecks = 0;
  let hasError = false;

  if (run && run.missionId === missionId) {
    if (run.outcome.kind === "finished") {
      const checks = run.outcome.result.checks;
      totalChecks = checks.length;
      passedChecks = checks.filter((c) => c.passed).length;
      hasError = run.outcome.result.error !== null;
    } else {
      hasError = true;
    }
  }

  const integrity = bossIntegrityPct(totalChecks, passedChecks, hasError, restored);

  return (
    <aside
      className={`crisis-boss-card${restored ? " contained" : ""}`}
      aria-label={`Crisis encounter: ${boss.threatName}`}
    >
      <div className="crisis-boss-emblem-wrap">
        <img
          src={boss.emblemSrc}
          alt={boss.threatName}
          width={64}
          height={64}
          className="crisis-boss-emblem"
        />
      </div>
      <div className="crisis-boss-main">
        <div className="crisis-boss-head">
          <span className="crisis-boss-tag">{restored ? "CONTAINED" : "CRISIS BOSS"}</span>
          <strong className="crisis-boss-threat">{boss.threatName}</strong>
          <span className="crisis-boss-pct">{integrity}%</span>
        </div>
        <p className="crisis-boss-title">{boss.title}</p>
        <p className="crisis-boss-subtitle muted">{boss.subtitle}</p>
        <div className="crisis-integrity-meter" aria-hidden="true">
          <span className="crisis-integrity-fill" style={{ width: `${integrity}%` }} />
        </div>
      </div>
    </aside>
  );
}
