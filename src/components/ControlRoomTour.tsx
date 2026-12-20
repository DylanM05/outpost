import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { missions } from "../content";
import type { Language, MissionKind } from "../content/parse";
import { REGIONS } from "../content/regions";
import { fileNameFor } from "./Bench";
import { MOD_KEY } from "./Results";

const TOUR_KEY = "outpost.tour.v1";

export function hasSeenTour(): boolean {
  try {
    return window.localStorage.getItem(TOUR_KEY) === "done";
  } catch {
    return false;
  }
}

export function markTourSeen() {
  try {
    window.localStorage.setItem(TOUR_KEY, "done");
  } catch {
    // Ignore storage errors in private mode or SSR.
  }
}

export interface TourStep {
  id: string;
  target: string;
  pane?: "brief" | "bench" | "plant";
  title: string;
  body: string;
  tip: string;
}

export function tourStepsFor(language: Language = "python", kind: MissionKind = "code", quiet = false, review = false): readonly TourStep[] {
  const fileName = fileNameFor(language);
  const bench = kind === "predict" ? {
    title: "Predict the output",
    body: `Read the program in ${fileName}. Type each line of output in Your prediction, including spaces and blank lines.`,
    tip: `Check prediction (${MOD_KEY}+Enter) submits your answer. The results mark which lines match.`,
  } : kind === "terminal" ? {
    title: "Check your terminal work",
    body: "Type commands in the Linux terminal. Check tests your work without recording a submission.",
    tip: "Submit runs all checks. If the briefing asks for a report, fill it in before submitting.",
  } : {
    title: "Run examples, then submit",
    body: `Write your solution in ${fileName}. Use Run (${MOD_KEY}+Enter) to test the visible examples without recording an attempt.`,
    tip: `Submit (${MOD_KEY}+Shift+Enter) runs the full checks and records your attempt.`,
  };
  return [
  {
    id: "brief",
    target: "brief",
    pane: "brief",
    title: "Read the briefing and objective",
    body: review ? "This maintenance call revisits a skill from an earlier repair. Read the objective and try it from memory."
      : "Read the objective to see what the repair needs. Use the shortcuts above the objective to open the lesson, get hints or write a note.",
    tip: review ? "You can return to the campaign and resume the call later with your draft intact."
      : "Pin a repair or add a note to find it later in the Atlas notebook.",
  },
  { id: "bench", target: "bench-controls", pane: "bench", ...bench },
  {
    id: "board",
    target: "mimic-board",
    pane: "plant",
    title: "Choose a system on the board",
    body: "Every lamp on this schematic is a system in the current region, with a pip underneath for each repair it needs. Click any ready or lit lamp to jump straight there.",
    tip: "Systems lists each repair count. Log shows completed repairs. Some missions also have a live tool beside the Board tab.",
  },
  {
    id: "atlas",
    target: "region-switcher",
    title: "Switch acts or search with the Station Atlas",
    body: `Press ${MOD_KEY}+K or select Atlas to search ${missions.length} missions across ${REGIONS.length} acts. Search also finds your notes.`,
    tip: "Choose Projects to preview a final assignment and find repairs that teach its skills.",
  },
  {
    id: "tools",
    target: "topbar-tools",
    title: "Support, Skills, and Progress",
    body: quiet ? "Use Support to adjust starter code. Skills shows what you have practiced, demonstrated and retained."
      : "Orders suggests your next repair and lists rewards. Select your portrait to set a weekly goal or download a completed project.",
    tip: "Open Progress anytime to switch Day/Night shift, toggle Focus mode or sound effects, or save a backup.",
  },
  ];
}

export const TOUR_STEPS: readonly TourStep[] = tourStepsFor("python");

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface Props {
  open: boolean;
  language?: Language;
  kind?: MissionKind;
  quiet?: boolean;
  review?: boolean;
  onClose(): void;
  onFocusPane?: (pane: "brief" | "bench" | "plant") => void;
}

export function ControlRoomTour({ open, language = "python", kind, quiet, review, onClose, onFocusPane }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(300);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  const steps = useMemo(() => tourStepsFor(language, kind, quiet, review), [language, kind, quiet, review]);
  const step = steps[stepIndex] ?? steps[0];
  const isLast = stepIndex === steps.length - 1;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    setStepIndex(0);
    card.current?.querySelector<HTMLButtonElement>(".primary")?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open || !step.pane || !onFocusPane) return;
    onFocusPane(step.pane);
  }, [open, step.pane, onFocusPane]);

  useLayoutEffect(() => {
    if (!open) return;

    const panel = card.current;
    if (!panel) return;
    panel.scrollTop = 0;
    const measureHeight = () => setCardHeight(panel.offsetHeight);
    measureHeight();
    const observer = new ResizeObserver(measureHeight);
    observer.observe(panel);

    const measure = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (!el) {
        setRect(null);
        return;
      }
      const box = el.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) {
        setRect(null);
        return;
      }
      const pad = 6;
      setRect({
        top: Math.max(4, box.top - pad),
        left: Math.max(4, box.left - pad),
        width: Math.min(window.innerWidth - 8, box.width + pad * 2),
        height: Math.min(window.innerHeight - 8, box.height + pad * 2),
      });
    };

    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step.target, stepIndex]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        markTourSeen();
        onClose();
      } else if (!card.current?.contains(event.target as Node)) {
        return;
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (isLast) {
          markTourSeen();
          onClose();
        } else {
          setStepIndex((i) => Math.min(i + 1, steps.length - 1));
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setStepIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isLast, steps.length, onClose]);

  if (!open) return null;

  const finish = () => {
    markTourSeen();
    onClose();
  };

  // Position the enamel callout beside or beneath the highlighted region,
  // staying strictly inside the viewport.
  const cardStyle = computeCardPosition(rect, viewport.width, viewport.height, cardHeight);

  return (
    <div className="tour-layer" role="dialog" aria-modal="false" aria-labelledby="tour-step-title">
      {rect ? (
        <div
          className="tour-spotlight"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
          aria-hidden="true"
        />
      ) : (
        <div className="tour-backdrop" aria-hidden="true" />
      )}

      <div className="tour-card" ref={card} style={cardStyle}>
        <div className="tour-head">
          <span>Step {stepIndex + 1} of {steps.length}</span>
          <span className="tour-progress" aria-hidden="true">
            {steps.map((item, i) => <span key={item.id} className={i <= stepIndex ? "lit" : undefined} />)}
          </span>
          <button type="button" className="link tour-skip" onClick={finish}>
            Skip tour
          </button>
        </div>
        <h3 id="tour-step-title" aria-live="polite">{step.title}</h3>
        <p className="tour-body">{step.body}</p>
        <p className="tour-tip">{step.tip}</p>
        <div className="tour-actions">
          <button
            type="button"
            className="quiet"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            Back
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              if (isLast) finish();
              else setStepIndex((i) => Math.min(i + 1, steps.length - 1));
            }}
          >
            {isLast ? "Start repairing" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

function computeCardPosition(rect: Rect | null, vw: number, vh: number, cardHeight: number): React.CSSProperties {
  if (!rect) return { bottom: 12, right: 12 };
  if (vw <= 820) {
    // Keep the highlighted controls visible when they sit near the bottom.
    return rect.top >= cardHeight + 24 ? { top: 12, bottom: "auto" } : {};
  }
  const cardWidth = Math.min(370, vw - 32);
  const gap = 14;
  const clampLeft = (x: number) => Math.max(16, Math.min(x, vw - cardWidth - 16));
  const clampTop = (y: number) => Math.max(16, Math.min(y, vh - cardHeight - 16));

  // If the target is tall (like the full Briefing or Mimic Board), place card to its side.
  if (rect.height > vh * 0.45) {
    const spaceRight = vw - (rect.left + rect.width);
    const spaceLeft = rect.left;
    if (spaceRight >= cardWidth + gap + 16) {
      return {
        top: `${clampTop(rect.top + 36)}px`,
        left: `${rect.left + rect.width + gap}px`,
        width: `${cardWidth}px`,
      };
    }
    if (spaceLeft >= cardWidth + gap + 16) {
      return {
        top: `${clampTop(rect.top + 36)}px`,
        left: `${rect.left - cardWidth - gap}px`,
        width: `${cardWidth}px`,
      };
    }
  }

  // Prefer below the target if there is room; otherwise above.
  const spaceBelow = vh - (rect.top + rect.height);
  if (spaceBelow >= cardHeight + gap) {
    return {
      top: `${rect.top + rect.height + gap}px`,
      left: `${clampLeft(rect.left)}px`,
      width: `${cardWidth}px`,
    };
  }
  return {
    top: `${clampTop(rect.top - cardHeight - gap)}px`,
    left: `${clampLeft(rect.left)}px`,
    width: `${cardWidth}px`,
  };
}
