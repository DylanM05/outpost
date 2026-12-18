import { downloadBackup, type SaveData } from "./save";

const REQUEST_KEY = "outpost.persistenceRequested";
export const REMINDER_KEY = "outpost.backupReminder";
const DAY = 86_400_000;

export type Persistence = "granted" | "denied" | "unavailable";

async function checkPersistence(retry: boolean): Promise<Persistence> {
  try {
    const storage = navigator.storage;
    if (!retry && typeof storage?.persisted === "function" && await storage.persisted()) return "granted";
    if (typeof storage?.persist !== "function") return "unavailable";

    // Remember the attempt, never the permission. The browser can revoke it.
    if (!retry && window.localStorage.getItem(REQUEST_KEY)) return "denied";
    try {
      window.localStorage.setItem(REQUEST_KEY, "1");
    } catch {
      // Don't launch an automatic prompt on every visit if storage is blocked.
      if (!retry) return "unavailable";
    }
    return await storage.persist() ? "granted" : "denied";
  } catch {
    return "unavailable";
  }
}

// StrictMode may mount the menu twice while a browser prompt is still open.
let pending: Promise<Persistence> | undefined;
export function requestPersistence(retry = false): Promise<Persistence> {
  pending ??= checkPersistence(retry).finally(() => { pending = undefined; });
  return pending;
}

export type BackupEvent = { kind: "backup" | "later"; at: number };

export function readBackupEvent(): BackupEvent | null {
  try {
    const event = JSON.parse(window.localStorage.getItem(REMINDER_KEY) ?? "null");
    if ((event?.kind === "backup" || event?.kind === "later") &&
        Number.isSafeInteger(event.at) && event.at > 0 && event.at <= Date.now()) return event;
  } catch {
    // Older saves and restricted browsers can still download a backup.
  }
  return null;
}

export function recordBackupEvent(kind: BackupEvent["kind"]): BackupEvent {
  const event = { kind, at: Date.now() };
  try {
    window.localStorage.setItem(REMINDER_KEY, JSON.stringify(event));
  } catch {
    // Keep the reminder dismissed in memory for this session.
  }
  return event;
}

export function clearBackupEvent() {
  try {
    window.localStorage.removeItem(REMINDER_KEY);
  } catch {
    // The game's save warning handles unavailable storage.
  }
}

export function downloadProgress(save: SaveData) {
  downloadBackup(JSON.stringify(save, null, 2));
  return recordBackupEvent("backup");
}

export function nextBackupReminder(event: BackupEvent | null, persistence: Persistence): number {
  if (!event) return 0;
  const days = event.kind === "later" ? 1 : persistence === "granted" ? 30 : 7;
  return event.at + days * DAY;
}
