import { useEffect, useState } from "react";
import {
  nextBackupReminder, readBackupEvent, REMINDER_KEY, requestPersistence, type Persistence,
} from "../game/saveProtection";

export function useSaveProtection(available: boolean, hasProgress: boolean, now: number) {
  const [status, setStatus] = useState<Persistence | "checking">("checking");
  const [event, setEvent] = useState(readBackupEvent);

  useEffect(() => {
    if (!available) return;
    let active = true;
    setStatus("checking");
    setEvent(readBackupEvent());
    void requestPersistence().then(result => {
      if (active) setStatus(result);
    });
    return () => { active = false; };
  }, [available]);

  useEffect(() => {
    const sync = (change: StorageEvent) => {
      if (change.key === REMINDER_KEY || change.key === null) setEvent(readBackupEvent());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const dueAt = nextBackupReminder(event, status === "checking" ? "granted" : status);

  const retry = async () => {
    setStatus("checking");
    setStatus(await requestPersistence(true));
  };

  return { status, retry, setEvent, due: available && hasProgress && now >= dueAt };
}
