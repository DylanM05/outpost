import { useEffect, useState } from "react";

export function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function NoHelpTimer({ missionId, onTick }: { missionId: string; onTick: (seconds: number) => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    let visibleMs = 0;
    let since: number | null = null;
    const tick = () => {
      const now = performance.now();
      if (since !== null) visibleMs += now - since;
      since = document.visibilityState === "visible" ? now : null;
      const seconds = Math.floor(visibleMs / 1000);
      setElapsed(seconds);
      onTick(seconds);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    const timer = window.setInterval(tick, 1000);
    return () => {
      document.removeEventListener("visibilitychange", tick);
      window.clearInterval(timer);
    };
  }, [missionId, onTick]);
  return <span className="no-help-timer" role="timer" title="Time on this mission">{formatElapsed(elapsed)}</span>;
}
