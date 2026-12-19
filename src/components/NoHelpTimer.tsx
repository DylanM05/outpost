import { useEffect, useState } from "react";

export function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function startVisibleTimer(onTick: (seconds: number) => void): () => void {
  let visibleMs = 0;
  let since: number | null = null;
  const tick = () => {
    const now = performance.now();
    if (since !== null) visibleMs += now - since;
    since = document.visibilityState === "visible" ? now : null;
    onTick(Math.floor(visibleMs / 1000));
  };
  tick();
  document.addEventListener("visibilitychange", tick);
  const timer = window.setInterval(tick, 1000);
  return () => {
    document.removeEventListener("visibilitychange", tick);
    window.clearInterval(timer);
  };
}

export function NoHelpTimer({ missionId, onTick }: { missionId: string; onTick: (seconds: number) => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => startVisibleTimer(seconds => {
    setElapsed(seconds);
    onTick(seconds);
  }), [missionId, onTick]);
  return <span className="no-help-timer" role="timer" title="Time on this mission">{formatElapsed(elapsed)}</span>;
}
