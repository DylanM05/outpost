import type { RewardPanel, RpgEvent } from "../game/rpg";

const panelLabels: Record<RewardPanel, string> = {
  depot: "Orders", dossier: "Dossier", locker: "Locker", crates: "Crates", supplies: "Supplies",
};

export interface RpgToastItem {
  id: string;
  event: RpgEvent;
}

export interface RpgToastsProps {
  toasts: RpgToastItem[];
  quiet?: boolean;
  onDismiss(id: string): void;
  onAction(action: NonNullable<RpgEvent["action"]>): void;
}

export function RpgToasts({ toasts, quiet = false, onDismiss, onAction }: RpgToastsProps) {
  if (quiet || toasts.length === 0) return null;

  return (
    <div className="rpg-toasts" role="region" aria-live="polite" aria-label="Mission alerts">
      {toasts.map(({ id, event }) => (
        <div key={id} className={`rpg-toast kind-${event.kind}`} role="status">
          <div className="rpg-toast-copy">
            <strong>{event.title}</strong>
            {event.detail && <p className="muted">{event.detail}</p>}
          </div>
          <div className="rpg-toast-actions">
            {event.action && (
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  onAction(event.action!);
                  onDismiss(id);
                }}
              >
                {panelLabels[event.action]}
              </button>
            )}
            <button
              type="button"
              className="quiet rpg-toast-close"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(id)}
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
