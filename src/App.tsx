import { useEffect, useReducer, useState } from "react";
import { Game } from "./components/Game";
import { Onboarding } from "./components/Onboarding";
import { missions } from "./content";
import { downloadBackup, emptySave, loadSave, parseSave, reducer, storeSave } from "./game/save";
import { downloadProgress, recordBackupEvent } from "./game/saveProtection";
import { applyTheme, loadTheme } from "./game/theme";

export function App() {
  const [initial] = useState(loadSave);
  const [save, dispatch] = useReducer(reducer, initial, (loaded) => loaded.kind === "ready" ? loaded.save : emptySave());
  const [recovering, setRecovering] = useState(initial.kind === "unreadable");
  const [temporary, setTemporary] = useState(initial.kind === "unavailable");
  const [writeFailed, setWriteFailed] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!recovering && !temporary) setWriteFailed(!storeSave(save));
  }, [save, recovering, temporary]);
  useEffect(() => applyTheme(loadTheme()), []);

  if (recovering && initial.kind === "unreadable") {
    return (
      <main className="save-recovery">
        <h1>Recover your Outpost progress</h1>
        <p>Outpost couldn't read this browser's save. The original is still in place. Download a copy before replacing it.</p>
        <button className="primary" onClick={() => downloadBackup(initial.raw, "outpost-recovery")}>Download original save</button>
        <label>
          Restore a progress backup
          <input type="file" accept=".json,application/json" onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            const restored = await file.text().then(parseSave).catch(() => null);
            if (!restored) {
              setProblem("Outpost couldn't read that backup. Your original save is unchanged.");
              return;
            }
            if (!window.confirm("Replace the unreadable browser save with this backup?")) return;
            recordBackupEvent("backup");
            dispatch({ type: "load", save: restored });
            setRecovering(false);
          }} />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button className="quiet" onClick={() => {
          setTemporary(true);
          setRecovering(false);
        }}>Play without replacing the original</button>
      </main>
    );
  }

  return (
    <>
      {(temporary || writeFailed) && (
        <div className="save-warning" role="alert">
          {temporary ? "This session is temporary." : "The browser couldn't save your latest changes."}
          {" "}Download your progress before closing this tab.
          <button onClick={() => downloadProgress(save)}>Download backup</button>
          {writeFailed && <button onClick={() => setWriteFailed(!storeSave(save))}>Retry save</button>}
        </div>
      )}
      {save.profile ? (
        <Game save={save} profile={save.profile} dispatch={dispatch} localSaveAvailable={!temporary && !writeFailed} />
      ) : (
        <Onboarding
          missions={missions}
          save={save}
          onRestore={restored => {
            recordBackupEvent("backup");
            dispatch({ type: "load", save: restored });
          }}
          onStart={(profile, missionId, identity) => {
            dispatch({ type: "start", profile, missionId });
            if (identity) dispatch({ type: "rpg-set-identity", ...identity, activeTitle: null });
          }}
        />
      )}
    </>
  );
}
