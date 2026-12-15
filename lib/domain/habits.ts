import { addDaysToDateString } from "./dates";
import type { Habit, HabitCompletion } from "@/types";

function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
}

/**
 * Returns true if the habit is active and scheduled/due on the given YYYY-MM-DD date.
 */
export function isHabitDueOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.deleted_at || habit.archived) return false;
  if (dateStr < habit.start_date) return false;

  const day = getDayOfWeek(dateStr);

  switch (habit.recurrence) {
    case "daily":
      return true;
    case "weekdays":
      return day >= 1 && day <= 5;
    case "weekly":
      return day === getDayOfWeek(habit.start_date);
    case "custom":
      return Boolean(habit.custom_days?.includes(day));
    default:
      return false;
  }
}

/**
 * Calculates the current streak of consecutive due days completed up to todayStr.
 * If today is due and not yet completed, the streak is counted up to yesterday.
 */
export function getHabitStreak(
  habit: Habit,
  completions: HabitCompletion[],
  todayStr: string
): number {
  const completedDates = new Set(
    completions
      .filter((c) => !c.deleted_at && c.habit_id === habit.id)
      .map((c) => c.date)
  );

  let streak = 0;
  let cursor = todayStr;

  // If today is due and not completed yet, start checking from yesterday
  if (isHabitDueOnDate(habit, todayStr) && !completedDates.has(todayStr)) {
    cursor = addDaysToDateString(todayStr, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (cursor < habit.start_date) break;
    if (isHabitDueOnDate(habit, cursor)) {
      if (completedDates.has(cursor)) {
        streak++;
      } else {
        break;
      }
    }
    cursor = addDaysToDateString(cursor, -1);
  }

  return streak;
}

export interface HabitDayHistory {
  date: string;
  due: boolean;
  completed: boolean;
}

/**
 * Returns the last `days` days (oldest -> newest) of due/completion status.
 */
export function getRecentHabitHistory(
  habit: Habit,
  completions: HabitCompletion[],
  todayStr: string,
  days = 7
): HabitDayHistory[] {
  const completedDates = new Set(
    completions
      .filter((c) => !c.deleted_at && c.habit_id === habit.id)
      .map((c) => c.date)
  );

  const history: HabitDayHistory[] = [];
  for (let offset = -(days - 1); offset <= 0; offset++) {
    const date = addDaysToDateString(todayStr, offset);
    history.push({
      date,
      due: isHabitDueOnDate(habit, date),
      completed: completedDates.has(date),
    });
  }
  return history;
}
