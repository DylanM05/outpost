import { useRef, useState, type FormEvent } from "react";
import { allMissions, regionOf } from "../content";
import { TRACKS, trackOfRegion, type TrackId } from "../content/regions";
import type { Mission, SupportLevel } from "../content/parse";
import { SUPPORT_FOR_EXPERIENCE, SUPPORT_LABEL, resumeTrack } from "../game/rules";
import type { Background, Experience, Profile, SaveData } from "../game/save";
import { avatarById, type AvatarId } from "../content/avatars";
import { PortraitPicker } from "./PortraitPicker";
import { PlacementCheck } from "./PlacementCheck";
import { parseSave } from "../game/save";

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

// These paths assume variables, functions and loops.
const NEEDS_PROGRAMMING: ReadonlySet<TrackId> = new Set(["javascript", "typescript", "agents"]);

interface Props {
  missions: Mission[];
  save: SaveData;
  onRestore?(save: SaveData): void;
  onStart(profile: Profile, startingMissionId: string, identity?: { callsign: string; avatarId: AvatarId }): void;
}

export function Onboarding({ missions, save, onStart, onRestore }: Props) {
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
  const agentsFirst = track === "agents" && !returning && save.routeChoice !== "job-ready";
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const backup = useRef<HTMLInputElement>(null);
  const steps = save.rpg ? ["Path", "Experience"] : ["Path", "Experience", "Engineer"];
  const selected = TRACKS.find((t) => t.id === track)!;
  const changeStep = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  };

  const [suggestion, setSuggestion] = useState<SupportLevel | null>(null);
  const [useSuggestion, setUseSuggestion] = useState(false);
  const chooseTrack = (next: TrackId) => {
    setTrack(next);
    setSuggestion(null);
    setUseSuggestion(false);
  };
  const hasLanguageBackground =
    TRACKS.some((t) => background.includes(t.id)) || background.includes("other-language");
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
    if (step < steps.length - 1) {
      if (step === 0 || experience) changeStep(step + 1);
      return;
    }
    if (experience && support) {
      const profile: Profile = { experience, background, support };
      if (Object.keys(trackSupport).length) profile.trackSupport = trackSupport;
      // Its regions build on each other, so Continue stays on the path. A
      // returning player keeps the route setting they had.
      if (agentsFirst) profile.route = "off";
      const startMission = resumeTrack(missions, track, { ...save, profile }) ?? missions[0];
      onStart(profile, startMission.id, save.rpg ? undefined : { callsign, avatarId });
    }
  };

  return (
    <main className="arrival">
      <div className="vista">
        <div className="ridge-logo">
          <img src="/favicon.svg" alt="" width={45} height={45} />
          Outpost
        </div>
        <div className="dispatch">
          <h1>Kestrel Ridge</h1>
          <p>
            The station’s been dark for 211 days. Write real code to bring it back online, one mission at a time.
          </p>
        </div>
      </div>
      <form className="intake" onSubmit={submit}>
        <nav aria-label="Setup steps">
          {steps.map((label, i) => (
            <button
              type="button"
              key={label}
              disabled={i > step && i > 1 && !experience}
              aria-current={step === i ? "step" : undefined}
              onClick={() => changeStep(i)}
            >
              <span>{i < step ? "✓" : i + 1}</span>
              {label}
            </button>
          ))}
        </nav>
        <h2 ref={heading} tabIndex={-1}>
          {["Choose your path", "How much have you coded?", "Meet your engineer"][step]}
        </h2>
        <div hidden={step !== 0}>
          <p className="intro">Pick where to start. Switch anytime without losing progress.</p>
          <fieldset className="paths">
            <legend className="sr-only">Starting path</legend>
            {TRACKS.map((option) => (
              <label key={option.id}>
                <input
                  type="radio"
                  name="track"
                  value={option.id}
                  checked={track === option.id}
                  onChange={() => chooseTrack(option.id)}
                />
                <img src={`/art/paths/${option.id}.svg`} alt="" width={32} height={32} />
                {option.name.split(" &")[0]}
              </label>
            ))}
          </fieldset>
          <div className="path-info" aria-live="polite">
            <strong>{selected.name}</strong>
            <p>
              {track === "typescript"
                ? "Learn to model data with types, generics and guards. It builds on JavaScript."
                : selected.summary}
            </p>
          </div>
        </div>
        <div hidden={step !== 1}>
          <p className="intro">
            This sets how much help you’ll get in {selected.shortName}. You can change it later.
          </p>
          <fieldset>
            <legend className="sr-only">How much code have you written?</legend>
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

          {experience === "new" && NEEDS_PROGRAMMING.has(track) && (
            <p className="field-note" role="status">
              {selected.name} expects you to know variables, functions and loops already. Python teaches them from the start.{" "}
              <button type="button" className="link" onClick={() => chooseTrack("python")}>Start with Python instead</button>
            </p>
          )}

          <details className="known">
            <summary>Languages and tools you know (optional)</summary>
            <fieldset>
              <legend className="sr-only">
                Which of these have you used? <span className="optional">Optional</span>
              </legend>
              <p className="field-note">
                Select the languages you know. If you already program, other paths start on Standard.
                Each mission opens with its objective. Choose Lesson when you want help.
              </p>
              <div className="chips">
                {BACKGROUND_OPTIONS.map((option) => (
                  <label key={option.id} className="chip">
                    <input
                      type="checkbox"
                      checked={background.includes(option.id)}
                      onChange={() => toggle(option.id)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </details>

          <PlacementCheck
            key={track}
            track={track}
            onChoose={(level) => {
              setSuggestion(level);
              setUseSuggestion(false);
            }}
          />
          {suggestion && (
            <label className="placement-apply">
              <input
                type="checkbox"
                checked={useSuggestion}
                onChange={(event) => setUseSuggestion(event.target.checked)}
              />
              Use {SUPPORT_LABEL[suggestion]} support for this path
            </label>
          )}
        </div>
        <div hidden={step !== 2}>
          <p className="intro">Add a callsign or keep the default.</p>
          <p className="field-note">
            {agentsFirst
              ? "Continue will take you through Agentic work. You can switch to the job-ready route at any time."
              : "Not sure where to go? Follow the job-ready route. Everything else is an optional side trip."}
          </p>
          {!save.rpg && (
            <fieldset className="engineer-setup">
              <legend className="sr-only">Your engineer</legend>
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

              <h3>Choose a portrait</h3>
              <PortraitPicker value={avatarId} onChange={setAvatarId} />

              <p className="field-note">You can edit both later in your dossier.</p>
            </fieldset>
          )}
        </div>
        {step > 0 && startingLevel && (
          <p className="support-note">
            {selected.shortName} · {SUPPORT_LABEL[startingLevel]} support
          </p>
        )}
        <div className="step-actions">
          {step > 0 && (
            <button type="button" onClick={() => changeStep(step - 1)}>
              Back
            </button>
          )}
          <button className="advance" type="submit" disabled={step === 1 && !experience}>
            {step < steps.length - 1
              ? "Continue"
              : returning
                ? "Return to the outpost"
                : "Start the first mission"}
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M3 11h16m-7-7 7 7-7 7" />
            </svg>
          </button>
        </div>
        {step === 0 && onRestore && (
          <div className="restore">
            Returning engineer?{" "}
            <button type="button" className="link" onClick={() => backup.current?.click()}>
              Load a backup
            </button>
            <input
              hidden
              ref={backup}
              type="file"
              accept=".json,application/json"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const restored = await file
                  .text()
                  .then(parseSave)
                  .catch(() => null);
                if (!restored)
                  return setProblem("Choose a valid Outpost JSON backup. Your progress is unchanged.");
                setProblem("");
                if (window.confirm("Replace progress in this browser with the selected backup?"))
                  onRestore(restored);
              }}
            />
            {problem && <p role="alert">{problem}</p>}
          </div>
        )}
      </form>
    </main>
  );
}
