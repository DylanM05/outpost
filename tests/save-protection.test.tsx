import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Game } from "../src/components/Game";
import { missions } from "../src/content";
import { downloadBackup, emptySave, parseSave, reducer } from "../src/game/save";
import {
  clearBackupEvent, downloadProgress, nextBackupReminder, readBackupEvent, recordBackupEvent,
  REMINDER_KEY, requestPersistence,
} from "../src/game/saveProtection";

const DAY = 86_400_000;
const now = Date.UTC(2026, 10, 11);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  const data = new Map<string, string>();
  vi.stubGlobal("window", { localStorage: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("an existing grant is checked without prompting", async () => {
  const persist = vi.fn();
  vi.stubGlobal("navigator", { storage: { persisted: async () => true, persist } });
  expect(await requestPersistence()).toBe("granted");
  expect(persist).not.toHaveBeenCalled();
});

test("concurrent mounts share one prompt, later visits recheck and players can retry", async () => {
  let granted = false;
  const persist = vi.fn(async () => granted);
  const persisted = vi.fn(async () => granted);
  vi.stubGlobal("navigator", { storage: { persisted, persist } });
  expect(await Promise.all([requestPersistence(), requestPersistence()])).toEqual(["denied", "denied"]);
  expect(await requestPersistence()).toBe("denied");
  expect(persist).toHaveBeenCalledTimes(1);
  persist.mockImplementationOnce(async () => { granted = true; return true; });
  expect(await requestPersistence(true)).toBe("granted");
  expect(await requestPersistence()).toBe("granted");
  granted = false;
  expect(await requestPersistence()).toBe("denied");
  expect(persist).toHaveBeenCalledTimes(2);
});

test("unsupported, blocked and throwing browsers fall back without interrupting saves", async () => {
  vi.stubGlobal("navigator", {});
  expect(await requestPersistence()).toBe("unavailable");
  vi.stubGlobal("navigator", { storage: { persist: async () => { throw new Error("blocked"); } } });
  expect(await requestPersistence()).toBe("unavailable");
  vi.stubGlobal("window", {});
  expect(await requestPersistence()).toBe("unavailable");
  expect(readBackupEvent()).toBeNull();
  expect(recordBackupEvent("later")).toEqual({ kind: "later", at: now });
  expect(() => clearBackupEvent()).not.toThrow();
});

test("backup and snooze intervals survive reloads and erase resets reminders", () => {
  expect(nextBackupReminder(null, "granted")).toBe(0);
  recordBackupEvent("backup");
  const backup = readBackupEvent();
  expect(nextBackupReminder(backup, "granted")).toBe(now + 30 * DAY);
  expect(nextBackupReminder(backup, "denied")).toBe(now + 7 * DAY);
  expect(nextBackupReminder(backup, "unavailable")).toBe(now + 7 * DAY);
  recordBackupEvent("later");
  expect(nextBackupReminder(readBackupEvent(), "granted")).toBe(now + DAY);
  clearBackupEvent();
  expect(readBackupEvent()).toBeNull();
});

test("invalid metadata and a clock rollback cannot suppress reminders indefinitely", () => {
  for (const raw of ["?", "null", '{"at":1}', '{"kind":"backup","at":"bad"}', JSON.stringify({ kind: "later", at: now + DAY })]) {
    window.localStorage.setItem(REMINDER_KEY, raw);
    expect(readBackupEvent()).toBeNull();
  }
});

test("only a progress download that starts resets the reminder, and metadata stays local", async () => {
  const save = emptySave();
  const click = vi.fn();
  const link = { click, download: "", href: "" };
  vi.stubGlobal("document", { createElement: () => link });
  downloadBackup("broken", "outpost-recovery");
  expect(readBackupEvent()).toBeNull();
  click.mockImplementationOnce(() => { throw new Error("failed"); });
  expect(() => downloadProgress(save)).toThrow();
  expect(readBackupEvent()).toBeNull();
  downloadProgress(save);
  expect(link.download).toMatch(/^outpost-progress-.*\.json$/);
  expect(readBackupEvent()).toEqual({ kind: "backup", at: now });
  const data = await (await fetch(link.href)).text();
  expect(parseSave(data)).toEqual(save);
  expect(JSON.parse(data)).toEqual(save);
  vi.runOnlyPendingTimers();
});

test("the Progress menu flags the first completed mission, respects snooze and skips temporary sessions", () => {
  const start = reducer(emptySave(), {
    type: "start", profile: { experience: "experienced", background: [], support: "standard" }, missionId: missions[0].id,
  });
  const completed = reducer(start, {
    type: "submitted", missionId: missions[0].id, support: "standard", passed: true, alsoRestores: [],
  });
  const render = (save: typeof start, available = true) => renderToStaticMarkup(
    <Game save={save} profile={save.profile!} dispatch={() => {}} localSaveAvailable={available} />,
  );
  expect(render(start)).not.toContain("Backup due");
  expect(render(completed, false)).not.toContain("Backup due");
  expect(render(completed)).toContain("Remind me tomorrow");
  recordBackupEvent("later");
  expect(render(completed)).not.toContain("Backup due");
  vi.setSystemTime(now + DAY);
  expect(render(completed)).toContain("Backup due");
  recordBackupEvent("backup");
  expect(render(completed)).not.toContain("Backup due");
});
