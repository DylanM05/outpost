export interface RpgPrefs {
  quietHud: boolean;
  soundEnabled: boolean;
}

const PREFS_KEY = "outpost.rpgPrefs.v1";

const DEFAULT_PREFS: RpgPrefs = {
  quietHud: false,
  soundEnabled: true,
};

export function loadRpgPrefs(): RpgPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<RpgPrefs> | null;
    if (!parsed || typeof parsed !== "object") return { ...DEFAULT_PREFS };
    return {
      quietHud: typeof parsed.quietHud === "boolean" ? parsed.quietHud : DEFAULT_PREFS.quietHud,
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : DEFAULT_PREFS.soundEnabled,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function storeRpgPrefs(prefs: RpgPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors in private mode or SSR.
  }
}
