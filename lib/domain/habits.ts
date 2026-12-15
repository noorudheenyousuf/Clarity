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
    case "flexible":
      return true;
    default:
      return false;
  }
}

export interface FlexibleHabitProgress {
  completedInPeriod: number;
  targetCount: number;
  period: "week" | "month" | "year";
  met: boolean;
}

/**
 * Calculates how many times a flexible-target habit has been completed
 * within the current week, month, or year containing `todayStr`.
 */
export function getFlexibleHabitProgress(
  habit: Habit,
  completions: HabitCompletion[],
  todayStr: string
): FlexibleHabitProgress | null {
  if (
    habit.recurrence !== "flexible" ||
    !habit.target_count ||
    !habit.target_period
  ) {
    return null;
  }

  const period = habit.target_period;
  const targetCount = habit.target_count;
  const day = getDayOfWeek(todayStr);

  const periodStart =
    period === "week"
      ? addDaysToDateString(todayStr, -day)
      : period === "month"
        ? `${todayStr.slice(0, 7)}-01`
        : `${todayStr.slice(0, 4)}-01-01`;

  const periodEnd =
    period === "week"
      ? addDaysToDateString(periodStart, 6)
      : period === "month"
        ? `${todayStr.slice(0, 7)}-31`
        : `${todayStr.slice(0, 4)}-12-31`;

  const uniqueDates = new Set(
    completions
      .filter(
        (c) =>
          !c.deleted_at &&
          c.habit_id === habit.id &&
          c.date >= periodStart &&
          c.date <= periodEnd
      )
      .map((c) => c.date)
  );

  const completedInPeriod = uniqueDates.size;

  return {
    completedInPeriod,
    targetCount,
    period,
    met: completedInPeriod >= targetCount,
  };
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
