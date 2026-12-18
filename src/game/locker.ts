import type { RpgState } from "./rpg";

export const TOOLS = [
  { id: "collector", name: "Salvage magnet", xp: 0, salvage: 4, condition: "on each new campaign repair.", badge: "first-light", goal: "Complete your first repair" },
  { id: "relay", name: "Relay tuner", xp: 20, salvage: 0, condition: "for each maintenance call you pass.", badge: "system-online", goal: "Restore one system" },
  { id: "coil", name: "Induction coil", xp: 10, salvage: 0, condition: "on clean campaign clears that earn XP.", badge: "boss-slayer", goal: "Beat your first crisis boss" },
] as const;

export const FINISHES = [
  { id: "ridge", name: "Ridge brass", color: "#ffbf57", surface: "#303128", cost: 0 },
  { id: "glacier", name: "Glacier blue", color: "#8cdeff", surface: "#17384d", cost: 150 },
  { id: "ember", name: "Kiln copper", color: "#ffa184", surface: "#4c2823", cost: 300 },
  { id: "pine", name: "Alpine pine", color: "#93efc2", surface: "#103c36", cost: 450 },
  { id: "polar", name: "Polar silver", color: "#e2efff", surface: "#35445b", cost: 600 },
] as const;
export type ToolId = typeof TOOLS[number]["id"];
export type FinishId = typeof FINISHES[number]["id"];
export interface Locker {
  tool: ToolId | null;
  finish: FinishId;
  owned: FinishId[];
}
export type LockerAction =
  | { type: "equip-tool"; tool: ToolId | null }
  | { type: "equip-finish"; finish: FinishId }
  | { type: "buy-finish"; finish: FinishId };

export function lockerOf(rpg: RpgState): Locker {
  return rpg.locker ?? { tool: null, finish: "ridge", owned: ["ridge"] };
}

export function validLocker(locker: Locker, badges: RpgState["badges"]): boolean {
  return !!locker && Array.isArray(locker.owned) && locker.owned.includes("ridge") &&
    locker.owned.includes(locker.finish) && new Set(locker.owned).size === locker.owned.length &&
    locker.owned.every((id) => FINISHES.some((f) => f.id === id)) &&
    (locker.tool === null || TOOLS.some((tool) => tool.id === locker.tool && !!badges[tool.badge]));
}

export function changeLocker(rpg: RpgState, action: LockerAction): RpgState {
  const locker = lockerOf(rpg);
  if (action.type === "equip-tool") {
    const next = { ...locker, tool: action.tool };
    return validLocker(next, rpg.badges) ? { ...rpg, locker: next } : rpg;
  }
  const finish = FINISHES.find((item) => item.id === action.finish);
  if (!finish) return rpg;
  const owned = locker.owned.includes(finish.id);
  if (action.type === "equip-finish") {
    return owned ? { ...rpg, locker: { ...locker, finish: finish.id } } : rpg;
  }
  if (owned || rpg.salvage < finish.cost) return rpg;
  return {
    ...rpg, salvage: rpg.salvage - finish.cost,
    locker: { ...locker, owned: [...locker.owned, finish.id], finish: finish.id },
  };
}

export function crateFinish(rpg: RpgState) {
  return FINISHES.find((finish) => !lockerOf(rpg).owned.includes(finish.id));
}

export function toolPayout(tool: typeof TOOLS[number]) {
  return tool.xp ? `+${tool.xp} XP` : `+${tool.salvage} salvage`;
}

export function earnedTool(rpg: RpgState, maintenance: boolean, firstClear: boolean, advancesSpree: boolean) {
  const tool = TOOLS.find((item) => item.id === rpg.locker?.tool);
  if (!tool) return;
  if (maintenance) return tool.id === "relay" ? tool : undefined;
  if (tool.id === "collector" && firstClear) return tool;
  if (tool.id === "coil" && advancesSpree) return tool;
}
