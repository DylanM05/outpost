import { useEffect, useRef, useState } from "react";
import { GoRunner } from "../go/runner";
import { shoreProgram } from "../go/shore";

interface Turn {
  command: string;
  reply: string;
}

export function ShoreConsole({ source }: { source?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const runner = useRef<GoRunner | null>(null);
  const prompt = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const cursor = useRef(0);
  const ended = turns.at(-1)?.command.toLowerCase() === "quit";

  useEffect(() => () => {
    runner.current?.dispose();
    runner.current = null;
  }, []);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);

  function restart() {
    setTurns([]);
    setError("");
    setDraft("");
    cursor.current = 0;
  }

  async function send(line: string) {
    const command = line.trim();
    if (!source || !command || busy || ended) return;
    setBusy(true);
    setError("");
    // Each WASI invocation has a fresh filesystem and stdin. Replay this
    // short session so navigation and cache state come from the learner.
    const input = [...turns.map(t => t.command), command].join("\n") + "\n";
    const engine = runner.current ??= new GoRunner();
    try {
      const outcome = await engine.run(shoreProgram(source, "browser"), "", "", { stdin: input });
      if (runner.current !== engine) return;
      if (outcome.kind === "timeout") return setError("The guide timed out. Check that your loop stops at end of input.");
      if (outcome.kind === "failed") return setError(outcome.message);
      const { stdout, error, stdoutTruncated } = outcome.result;
      if (error) return setError(error.message);
      if (stdoutTruncated) return setError("Output is full. Start a new survey to continue.");
      const reply = command.toLowerCase() === "quit" ? "Survey closed." : stdout.split("\n")[turns.length];
      if (!reply) return setError("No response. Check that your handler prints one line per command.");
      cursor.current = turns.length + 1;
      setTurns([...turns, { command, reply }]);
      setDraft("");
      prompt.current?.focus({ preventScroll: true });
    } finally {
      if (runner.current === engine) setBusy(false);
    }
  }

  return (
    <section className="shore-console" aria-label="Field guide">
      <header>
        <h2 className="panel-title">Field guide</h2>
        {turns.length > 0 && <button className="quiet" disabled={busy} onClick={restart}>New survey</button>}
      </header>
      {source ? <>
        <div className="shore-log" role="log" aria-label="Survey history" ref={log} tabIndex={0}>
          <p>Three coastal sites · Type help for commands</p>
          {turns.map(({ command, reply }, i) => (
            <div key={i}><b>› {command}</b><div>{reply}</div></div>
          ))}
        </div>
        {error && <p role="alert" className="fault-box">{error}</p>}
        {!ended && <>
          <form onSubmit={event => { event.preventDefault(); void send(draft); }}>
            <input ref={prompt} aria-label="Survey command" placeholder="Try list" autoComplete="off"
              spellCheck={false} autoCapitalize="none" readOnly={busy} value={draft} maxLength={100}
              onChange={e => { cursor.current = turns.length; setDraft(e.target.value); }}
              onKeyDown={e => {
                if (busy || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                e.preventDefault();
                cursor.current = Math.max(0, Math.min(turns.length, cursor.current + (e.key === "ArrowUp" ? -1 : 1)));
                setDraft(turns[cursor.current]?.command ?? "");
              }} />
            <button disabled={!draft.trim() || busy}>{busy ? "Running…" : "Send"}</button>
          </form>
          <div className="shore-actions">
            {["list", "prev", "next", "journal"].map(cmd =>
              <button className="quiet" disabled={busy} key={cmd} onClick={() => void send(cmd)}>{cmd}</button>)}
          </div>
          <p className="muted">Try inspect limpet or save limpet. A new survey clears this journal.</p>
        </>}
      </> : <p className="muted">Pass the visible checks to try your guide here.</p>}
    </section>
  );
}
