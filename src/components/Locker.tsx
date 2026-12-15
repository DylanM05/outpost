import { useState, type CSSProperties } from "react";
import { avatarById } from "../content/avatars";
import { FINISHES, lockerOf, toolPayout, TOOLS, type FinishId, type LockerAction } from "../game/locker";
import { activeTitleFor, levelFromXp, type RpgState } from "../game/rpg";

export function finishStyle(rpg: RpgState, id = lockerOf(rpg).finish): CSSProperties {
  const finish = FINISHES.find((f) => f.id === id) ?? FINISHES[0];
  return { "--enamel": finish.surface, "--trim": finish.color } as CSSProperties;
}

export function Locker({ rpg, initialFinish, onChange }: {
  rpg: RpgState;
  initialFinish?: FinishId;
  onChange(action: LockerAction): void;
}) {
  const locker = lockerOf(rpg);
  const [preview, setPreview] = useState(initialFinish ?? locker.finish);
  const [notice, setNotice] = useState("");
  const finish = FINISHES.find((f) => f.id === preview) ?? FINISHES[0];
  const owned = locker.owned.includes(preview);
  const equipped = preview === locker.finish;
  const shortfall = finish.cost - rpg.salvage;
  const avatar = avatarById(rpg.avatarId);
  const { level } = levelFromXp(rpg.xp);
  const tool = TOOLS.find((item) => item.id === locker.tool);

  return (
    <section className="locker" aria-label="Engineer locker">
      <div className="locker-identity">
        <div className="field-pass" style={finishStyle(rpg, preview)}>
          <svg viewBox="0 0 360 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <circle cx="273" cy="61" r="35" fill="var(--trim)" />
            <path fill="var(--enamel)" d="M0 89 34 75 86 94 166 50 203 79 251 42 270 60 282 55 360 92V176H0Z" />
            <path fill="currentColor" opacity=".42" d="m166 50-34 35 32-15 10 6 5-7 24 10Zm85-8-48 37 32-12 6 5 10-16 19 4 12-5 22 16-21-8-12 6Z" />
            <path fill="var(--trim)" opacity=".28" d="M0 85 62 105 103 90 139 103 223 80 260 96 312 73 360 83V176H0Z" />
            <path fill="var(--enamel)" d="M0 83 68 109 128 115 198 99 238 107 293 90 360 109V176H0Z" />
            <g stroke="currentColor" strokeWidth="1.4" fill="none" opacity=".85">
              <path d="m307 102 6-65 6 65m-10-27 9 10-11 11m9-30-7 9m4-38v-9m-9 32h18m-16-10h14M177 112q74 1 127-52m18 0q15 14 38 20" />
              <circle cx="313" cy="27" r="2" fill="var(--trim)" />
            </g>
            <path fill="#102026" d="M0 115 93 102 135 119 212 124 257 115 320 98 360 94V176H0Z" />
          </svg>
          <img src={avatar.src} alt={avatar.name} width={86} height={86} />
          <strong>{rpg.callsign}</strong>
          <span>{activeTitleFor(rpg)}</span>
          <b>Lv {level}</b>
        </div>
        <div className="finish-heading">
          <h3>Portrait finish</h3><span>{locker.owned.length} of {FINISHES.length} owned</span>
        </div>
        <div className="finish-options" role="group" aria-label="Preview a portrait finish">
          {FINISHES.map((f) => (
            <button key={f.id} type="button" style={finishStyle(rpg, f.id)}
              title={f.name} aria-label={f.name} aria-pressed={preview === f.id}
              onClick={() => { setPreview(f.id); setNotice(""); }}>
              <span>{locker.finish === f.id ? "✓" : ""}</span>
            </button>
          ))}
        </div>
        <div className="finish-buy">
          <strong>{finish.name}</strong>
          {equipped ? <span className="equipped-label">Equipped</span> : (
            <button className="primary" disabled={!owned && shortfall > 0} onClick={() => {
              onChange({ type: owned ? "equip-finish" : "buy-finish", finish: preview });
              setNotice(`${finish.name} equipped.`);
            }}>{owned ? "Equip" : `Buy & equip · ◆ ${finish.cost}`}</button>
          )}
        </div>
        <p className="locker-note">{!owned && shortfall > 0 ? `Earn ${shortfall} more salvage or open an Epic or Mythic crate.`
          : "Your finish appears on your portrait and dossier. It has no effect on scores."}</p>
      </div>
      <div className="tool-rack">
        <h3>Field tools</h3>
        <p className="locker-note">Equip one at a time. Switch for free between missions.</p>
        <ul>
          {TOOLS.map((item) => {
            const unlocked = Boolean(rpg.badges[item.badge]);
            const active = tool === item;
            return (
              <li key={item.id} className={active ? "installed" : undefined}>
                <img src={`/art/tools/${item.id}.svg`} alt="" width={60} height={60} />
                <div>
                  <strong>{item.name}</strong>
                  <p>{toolPayout(item)} {item.condition}</p>
                  {!unlocked && <span className="tool-goal">{item.goal} to unlock.</span>}
                </div>
                {unlocked && <button className="quiet" type="button" aria-label={`${active ? "Remove" : "Equip"} ${item.name}`}
                  onClick={() => {
                    onChange({ type: "equip-tool", tool: active ? null : item.id });
                    setNotice(`${item.name} ${active ? "removed" : "equipped"}.`);
                  }}>{active ? "Remove" : "Equip"}</button>}
              </li>
            );
          })}
        </ul>
        <p className="tool-status" role="status">{notice || (tool ? `${tool.name} equipped.` : "No tool equipped.")}</p>
      </div>
    </section>
  );
}
