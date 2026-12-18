import { calendarDaysBetween, localDateKey, type RpgState } from "./rpg";

export function streakStatus(rpg: RpgState, today = localDateKey()) {
  const gap = rpg.lastActiveDate ? calendarDaysBetween(rpg.lastActiveDate, today) : Infinity;
  const canFreeze = gap === 2 && rpg.inventory.cryoCells > 0;
  const days = gap <= 1 || canFreeze ? rpg.streakDays : 0;
  const note = canFreeze ? "Finish a repair today to use one Cryo Cell and keep your streak."
    : gap === 1 ? "Finish a repair or maintenance call today to extend your streak."
    : days === 0 ? "Complete a new repair or maintenance call to start a streak."
    : "Today counts toward your streak.";
  return { days, note };
}

export function practiceWeek(rpg: RpgState, today = localDateKey()) {
  const anchor = new Date(today + "T00:00:00Z");
  const monday = anchor.getUTCDate() - (anchor.getUTCDay() + 6) % 7;
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, index) => {
    const date = new Date(anchor);
    date.setUTCDate(monday + index);
    const key = date.toISOString().slice(0, 10);
    return { key, label, count: key <= today ? rpg.activityDays[key] ?? 0 : 0 };
  });
  const active = days.filter((day) => day.count > 0).length;
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const goal = rpg.weeklyGoal ?? 0;
  return { days, active, total, goal, achieved: goal > 0 && active >= goal };
}
