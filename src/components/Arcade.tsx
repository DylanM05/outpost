import { useEffect, useRef, useState } from "react";
import { HEIGHT, WIDTH, type ArcadeFrame } from "../python/arcade";

type Phase = "idle" | "loading" | "playing" | "paused" | "over" | "error";

export function Arcade({ source }: { source?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useRef<Worker | null>(null);
  const directions = useRef(new Set<string>());
  const [session, setSession] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("");
  const paused = useRef(false);

  function pause() {
    directions.current.clear();
    paused.current = true;
    setPhase(p => p === "playing" ? "paused" : p);
  }

  useEffect(() => {
    if (!session || !source) return;
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const worker = new Worker(new URL("../python/arcadeWorker.ts", import.meta.url), { type: "module" });
    active.current = worker;
    let timer = 0;
    let request = 0;
    let last = 0;
    function stop() {
      window.clearTimeout(timer);
      cancelAnimationFrame(request);
      active.current = null;
      directions.current.clear();
      worker.terminate();
    }
    function fail(reason: string) {
      stop();
      setPhase("error");
      setMessage(reason);
    }
    function tick(time: number) {
      if (paused.current) {
        last = 0;
        request = requestAnimationFrame(tick);
        return;
      }
      const keys = directions.current;
      const axis = Number(keys.has("right")) - Number(keys.has("left"));
      worker.postMessage({ axis, dt: last ? (time - last) / 1000 : 1 / 60 });
      last = time;
      timer = window.setTimeout(() => fail("A frame took over five seconds. Check your update loop."), 5000);
    }
    worker.onmessage = ({ data }: MessageEvent<ArcadeFrame | { error: string }>) => {
      if (active.current !== worker) return;
      window.clearTimeout(timer);
      if ("error" in data) return fail(data.error);
      context.putImageData(new ImageData(data.pixels, WIDTH, HEIGHT), 0, 0);
      setScore(data.score);
      if (data.over) {
        stop();
        setPhase("over");
        return;
      }
      setPhase(paused.current ? "paused" : "playing");
      request = requestAnimationFrame(tick);
    };
    worker.onerror = event => fail(event.message || "The game stopped. Run your code again.");
    worker.postMessage({ source });
    timer = window.setTimeout(() => fail("The game could not start. Check the connection and retry."), 45000);
    window.addEventListener("blur", pause);
    return () => {
      window.removeEventListener("blur", pause);
      stop();
    };
  }, [session, source]);

  function toggle() {
    if (phase === "playing") return pause();
    paused.current = false;
    if (phase === "paused") setPhase("playing");
    else {
      setMessage("");
      setPhase("loading");
      setScore(0);
      setSession(n => n + 1);
    }
    canvas.current?.focus({ preventScroll: true });
  }

  return (
    <section className="skiff-game" aria-label="Ice drift game"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) pause(); }}
      onKeyDown={event => {
        if (event.key === "Escape") pause();
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          directions.current.add(event.key === "ArrowLeft" ? "left" : "right");
        }
      }}
      onKeyUp={event => {
        if (event.key === "ArrowLeft") directions.current.delete("left");
        if (event.key === "ArrowRight") directions.current.delete("right");
      }}>
      <header><h2 className="panel-title">Ice drift</h2><output>Score {score}</output></header>
      {source ? <>
        <div className="skiff-screen">
          <canvas width={WIDTH} height={HEIGHT} ref={canvas} tabIndex={0}
            aria-label="Steer with the left and right arrows. Escape pauses the game." />
          {phase !== "playing" && <strong role="status">{{
            idle: "Ready to launch", loading: "Starting Pygame…", paused: "Paused",
            over: "Run ended", error: "Game stopped",
          }[phase]}</strong>}
        </div>
        {message && <p className="fault-box">{message}</p>}
        <div className="skiff-controls">
          {(["left", "right"] as const).map(direction => (
            <button key={direction} className="quiet" disabled={phase !== "playing"}
              onPointerDown={event => {
                event.currentTarget.setPointerCapture(event.pointerId);
                directions.current.add(direction);
              }}
              onLostPointerCapture={() => directions.current.delete(direction)}
              onPointerCancel={() => directions.current.delete(direction)}
              onPointerUp={() => directions.current.delete(direction)}
              onKeyDown={event => { if (event.key === " ") directions.current.add(direction); }}
              onKeyUp={event => { if (event.key === " ") directions.current.delete(direction); }}
              onBlur={() => directions.current.delete(direction)}>
              {direction === "left" ? "Left" : "Right"}
            </button>
          ))}
          <button disabled={phase === "loading"} onClick={toggle}>
            {phase === "playing" ? "Pause" : phase === "paused" ? "Resume" : session ? "Restart" : "Play"}
          </button>
        </div>
        <p className="muted">Hold Left or Right, or use the arrow keys. Collect amber buoys and avoid the ice.</p>
      </> : <p className="muted">Pass the visible checks to play your game here.</p>}
    </section>
  );
}
