import { useState, type FormEvent } from "react";
import { allMissions, regionOf, systemsIn } from "../content";
import { REGIONS, TRACKS, trackOfRegion, type TrackId } from "../content/regions";
import type { Mission, SupportLevel } from "../content/parse";
import { SUPPORT_FOR_EXPERIENCE, SUPPORT_LABEL, resumeTrack } from "../game/rules";
import type { Background, Experience, Profile, SaveData } from "../game/save";
import { avatarById, type AvatarId } from "../content/avatars";
import { PortraitPicker } from "./PortraitPicker";
import { PlacementCheck } from "./PlacementCheck";
import { Schematic } from "./Schematic";

const EXPERIENCE_OPTIONS: { id: Experience; label: string; detail: string }[] = [
  {
    id: "new",
    label: "I've never written code",
    detail: "Each mission walks you through the steps, with most of the code there for you to finish.",
  },
  {
    id: "tutorials",
    label: "I've followed tutorials, but I get stuck on my own",
    detail: "You get a starting point for each mission, and the lesson when you want it.",
  },
  {
    id: "small-programs",
    label: "I can write small programs",
    detail: "Every mission is open. Familiar languages start with less guidance.",
  },
  {
    id: "experienced",
    label: "I already program and want to fill gaps",
    detail: "Every mission is open. Pass an act’s final project to restore that act.",
  },
];

const BACKGROUND_OPTIONS: { id: Background; label: string }[] = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "sql", label: "SQL" },
  { id: "go", label: "Go" },
  { id: "c", label: "C" },
  { id: "other-language", label: "Another programming language" },
  { id: "terminal", label: "A terminal or command line" },
  { id: "git", label: "Git" },
];

interface Props {
  missions: Mission[];
  save: SaveData;
  onStart(profile: Profile, startingMissionId: string, identity?: { callsign: string; avatarId: AvatarId }): void;
}

export function Onboarding({ missions, save, onStart }: Props) {
  const [track, setTrack] = useState<TrackId>(() => {
    const current = allMissions.find((m) => m.id === save.currentMission);
    return current ? trackOfRegion(regionOf(current)) : "python";
  });
  const [callsign, setCallsign] = useState("");
  const [avatarId, setAvatarId] = useState<AvatarId>("ridge-mechanic");
  const portrait = avatarById(avatarId);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [background, setBackground] = useState<Background[]>([]);
  const support = experience ? SUPPORT_FOR_EXPERIENCE[experience] : null;
  const returning = Object.keys(save.completions).length > 0 || Object.keys(save.drafts).length > 0;
  const previewRegion = REGIONS.find((r) => r.track === track) ?? REGIONS[0];

  const [suggestion, setSuggestion] = useState<SupportLevel | null>(null);
  const [useSuggestion, setUseSuggestion] = useState(false);
  const hasLanguageBackground = TRACKS.some((t) => background.includes(t.id)) || background.includes("other-language");
  const trackSupport: Partial<Record<TrackId, SupportLevel>> =
    support === "challenge" && hasLanguageBackground
      ? Object.fromEntries(TRACKS.map((t) => [t.id, background.includes(t.id) ? "challenge" : "standard"]))
      : {};
  if (suggestion && useSuggestion) trackSupport[track] = suggestion;
  const startingLevel = trackSupport[track] ?? support;

  const toggle = (id: Background) =>
    setBackground((current) => (current.includes(id) ? current.filter((b) => b !== id) : [...current, id]));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (experience && support) {
      const profile: Profile = { experience, background, support };
      if (Object.keys(trackSupport).length) profile.trackSupport = trackSupport;
      const startMission = resumeTrack(missions, track, { ...save, profile }) ?? missions[0];
      onStart(profile, startMission.id, save.rpg ? undefined : { callsign, avatarId });
    }
  };

  return (
    <main className="onboarding">
      <form className="onboarding-form" onSubmit={submit}>
        <h1>Kestrel Ridge has been dark for 211 days.</h1>
        <p className="lede">
          You're the outpost's new maintenance engineer. Pick a language and bring the first station back online
          by writing code. Each path keeps its own progress, so you can switch at any time.
        </p>
        <p className="onboarding-route-note">Not sure where to go? Follow the job-ready route. Everything else is an optional side trip.</p>

        {!save.rpg && (
          <fieldset className="engineer-setup">
            <legend>Your engineer <span className="optional">Optional</span></legend>
            <div className="engineer-id">
              <img src={portrait.src} alt={portrait.name} width={64} height={64} />
              <label>
                Callsign
                <input
                  maxLength={24}
                  value={callsign}
                  onChange={(event) => setCallsign(event.target.value)}
                  placeholder="ENG-07"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
            </div>
            <details>
              <summary>Choose portrait · {portrait.name}</summary>
              <PortraitPicker value={avatarId} onChange={setAvatarId} />
            </details>
            <p className="field-note">Earn XP by repairing systems. Your portrait and callsign can change anytime in your dossier.</p>
          </fieldset>
        )}

        <fieldset>
          <legend>Which path do you want to start on?</legend>
          <p className="field-note">Every path starts unlocked. Switch paths from the top bar.</p>
          <div className="chips">
            {TRACKS.map((option) => (
              <label key={option.id} className="chip">
                <input
                  type="radio"
                  name="track"
                  value={option.id}
                  checked={track === option.id}
                  onChange={() => {
                    setTrack(option.id);
                    setSuggestion(null);
                    setUseSuggestion(false);
                  }}
                />
                {option.name}
              </label>
            ))}
          </div>
          {track === "typescript" && (
            <p className="field-note">
              TypeScript builds on JavaScript syntax — start on JavaScript first if variables, arrays, and functions are new.
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend>How much code have you written?</legend>
          {EXPERIENCE_OPTIONS.map((option) => (
            <label key={option.id} className="choice">
              <input
                type="radio"
                name="experience"
                value={option.id}
                checked={experience === option.id}
                onChange={() => setExperience(option.id)}
              />
              <span className="choice-label">{option.label}</span>
              <span className="choice-detail">{option.detail}</span>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>
            Which of these have you used? <span className="optional">Optional</span>
          </legend>
          <p className="field-note">
            If you already program, select the languages you know. Other paths will start on Standard with the lesson open.
          </p>
          <div className="chips">
            {BACKGROUND_OPTIONS.map((option) => (
              <label key={option.id} className="chip">
                <input type="checkbox" checked={background.includes(option.id)} onChange={() => toggle(option.id)} />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <PlacementCheck key={track} track={track} onChoose={(level) => {
          setSuggestion(level);
          setUseSuggestion(false);
        }} />
        {suggestion && (
          <label className="placement-apply">
            <input type="checkbox" checked={useSuggestion} onChange={(event) => setUseSuggestion(event.target.checked)} />
            Use {SUPPORT_LABEL[suggestion]} support for this path
          </label>
        )}

        <div className="onboarding-start">
          <button className="primary" type="submit" disabled={!experience}>
            {returning ? "Return to the outpost" : "Start the first mission"}
          </button>
          <p className="field-note">
            {startingLevel && experience
              ? `You'll start with ${SUPPORT_LABEL[startingLevel]} support. It adapts to each skill as you go, and you can fix one level from the top bar.`
              : "Choose an answer to continue."}
          </p>
        </div>
      </form>

      <div className="onboarding-board" aria-hidden="true">
        <Schematic
          missions={missions}
          systems={systemsIn(previewRegion.id)}
          save={save}
          act={previewRegion.act}
          title={previewRegion.name}
        />
      </div>
    </main>
  );
}
