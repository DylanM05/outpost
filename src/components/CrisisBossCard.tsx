import { bossForRegion } from "../content/bosses";
import { ASSESSMENT_HINT_THRESHOLD } from "../game/rules";
import { bossIntegrityPct } from "../game/rpg";
import type { RunRecord } from "./Bench";

export interface CrisisBossCardProps {
  regionId: string;
  missionId: string;
  run: RunRecord | null;
  restored: boolean;
  quiet?: boolean;
  submits?: number;
  terminal?: boolean;
}

export function CrisisBossCard({
  regionId,
  missionId,
  run,
  restored,
  quiet = false,
  submits = 0,
  terminal = false,
}: CrisisBossCardProps) {
  if (quiet) return null;
  const boss = bossForRegion(regionId);
  if (!boss) return null;

  const attempt = run?.missionId === missionId ? run : null;
  const result = attempt?.outcome.kind === "finished" ? attempt.outcome.result : null;
  const checks = result?.checks ?? [];
  const passed = checks.filter((check) => check.passed).length;
  const error = Boolean(attempt && (!result || result.error));
  const integrity = bossIntegrityPct(checks.length, passed, error, restored);
  const ready = !restored && attempt?.mode === "run" && integrity === 0;
  const visible = checks.filter((check) => !check.hidden);
  const nextCheck = visible.find((check) => !check.passed);
  const remaining = Math.max(0, ASSESSMENT_HINT_THRESHOLD - submits);
  const action = terminal ? "Check" : "Run";
  const status = restored ? "Crisis contained. The act is online."
    : error ? "Fix the error in Results, then try again."
    : ready ? "All visible checks passed. Submit to finish the project."
    : !checks.length ? `Use ${action} to test safely. Submit to earn an Epic crate.`
    : nextCheck ? `${passed}/${checks.length} passed. Try this check next: ${nextCheck.label}`
    : `${passed}/${checks.length} passed. Review the failed checks in Results.`;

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
          <span className="crisis-boss-pct">{ready ? "Ready to submit" : `${integrity}%`}</span>
        </div>
        <p className="crisis-boss-title">{boss.title}</p>
        <p className="crisis-boss-subtitle muted">{boss.subtitle}</p>
        {!ready && (
          <div className="crisis-integrity-meter" role="meter" aria-label="Threat remaining" aria-valuenow={integrity} aria-valuemin={0} aria-valuemax={100}>
            <span className="crisis-integrity-fill" style={{ width: `${integrity}%` }} />
          </div>
        )}
        <p className="crisis-status" role="status">{status}</p>
        {!restored && visible.length > 0 && (
          <details className="project-checks">
            <summary>Visible checks · {visible.filter((check) => check.passed).length}/{visible.length}</summary>
            <ol>
              {visible.map((check, index) => (
                <li key={index}>
                  <span className={check.passed ? "check-pass" : "check-fail"}>{check.passed ? "Passed" : "Failed"}</span>
                  {check.label}
                </li>
              ))}
            </ol>
          </details>
        )}
        {!restored && submits > 0 && (
          <p className="crisis-support">{remaining ? `Hints unlock after ${remaining} more submission.` : "Hints available in the briefing."}</p>
        )}
      </div>
    </aside>
  );
}
