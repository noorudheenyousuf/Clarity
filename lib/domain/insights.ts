import { format, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";
import { addDaysToDateString } from "./dates";
import { calculateGoalProgress, type GoalProgress } from "./goals";
import { isHabitDueOnDate } from "./habits";
import type {
  Goal,
  Habit,
  HabitCompletion,
  Milestone,
  Task,
  TaskReschedule,
} from "@/types";

export type InsightsRange = "daily" | "weekly" | "monthly";

export interface ChartPoint {
  label: string;
  count: number;
}

function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

/**
 * Computes completed task counts over daily (14d), weekly (8w), or monthly (6m) buckets.
 */
export function getCompletionSeries(
  tasks: Task[],
  todayStr: string,
  range: InsightsRange
): ChartPoint[] {
  const completedTasks = tasks.filter(
    (t) => !t.deleted_at && t.status === "completed" && t.completed_at
  );

  if (range === "daily") {
    const countsByDay = new Map<string, number>();
    for (const t of completedTasks) {
      const day = t.completed_at!.slice(0, 10);
      countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
    }
    return Array.from({ length: 14 }, (_, idx) => {
      const date = addDaysToDateString(todayStr, idx - 13);
      return {
        label: date.slice(5),
        count: countsByDay.get(date) ?? 0,
      };
    });
  }

  const today = parseDateStr(todayStr);

  if (range === "weekly") {
    const countsByWeek = new Map<string, number>();
    for (const t of completedTasks) {
      const dt = parseDateStr(t.completed_at!.slice(0, 10));
      const wk = format(startOfWeek(dt, { weekStartsOn: 0 }), "yyyy-MM-dd");
      countsByWeek.set(wk, (countsByWeek.get(wk) ?? 0) + 1);
    }
    return Array.from({ length: 8 }, (_, idx) => {
      const weekStart = startOfWeek(subWeeks(today, 7 - idx), {
        weekStartsOn: 0,
      });
      const key = format(weekStart, "yyyy-MM-dd");
      return {
        label: format(weekStart, "MMM d"),
        count: countsByWeek.get(key) ?? 0,
      };
    });
  }

  const countsByMonth = new Map<string, number>();
  for (const t of completedTasks) {
    const monthKey = t.completed_at!.slice(0, 7);
    countsByMonth.set(monthKey, (countsByMonth.get(monthKey) ?? 0) + 1);
  }
  return Array.from({ length: 6 }, (_, idx) => {
    const monthStart = startOfMonth(subMonths(today, 5 - idx));
    const key = format(monthStart, "yyyy-MM");
    return {
      label: format(monthStart, "MMM"),
      count: countsByMonth.get(key) ?? 0,
    };
  });
}

/**
 * Computes reschedule counts per day for the last 14 days.
 */
export function getRescheduleTrendSeries(
  reschedules: TaskReschedule[],
  todayStr: string
): ChartPoint[] {
  const countsByDay = new Map<string, number>();
  for (const r of reschedules) {
    if (r.deleted_at) continue;
    const day = r.at.slice(0, 10);
    countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
  }

  return Array.from({ length: 14 }, (_, idx) => {
    const date = addDaysToDateString(todayStr, idx - 13);
    return {
      label: date.slice(5),
      count: countsByDay.get(date) ?? 0,
    };
  });
}

/**
 * Computes 7-day habit consistency percentage across all active habits.
 */
export function getHabitConsistencySummary(
  habits: Habit[],
  completions: HabitCompletion[],
  todayStr: string
): { dueCount: number; completedCount: number; percentage: number } {
  const activeHabits = habits.filter((h) => !h.deleted_at && !h.archived);
  const completedKeys = new Set(
    completions
      .filter((c) => !c.deleted_at)
      .map((c) => `${c.habit_id}::${c.date}`)
  );

  let dueCount = 0;
  let completedCount = 0;

  for (let offset = -6; offset <= 0; offset++) {
    const date = addDaysToDateString(todayStr, offset);
    for (const habit of activeHabits) {
      if (isHabitDueOnDate(habit, date)) {
        dueCount++;
        if (completedKeys.has(`${habit.id}::${date}`)) {
          completedCount++;
        }
      }
    }
  }

  const percentage =
    dueCount === 0 ? 0 : Math.round((completedCount / dueCount) * 100);

  return { dueCount, completedCount, percentage };
}

export interface WeeklyReviewSummary {
  completedThisWeek: Task[];
  unfinishedTasks: Task[];
  goalsWithProgress: Array<{ goal: Goal; progress: GoalProgress }>;
  nextWeekPriorities: Task[];
}

/**
 * Aggregates Weekly Review sections: completed (7d), unfinished (<= today),
 * goal progress, and next-week priorities.
 */
export function getWeeklyReviewSummary(
  tasks: Task[],
  goals: Goal[],
  milestones: Milestone[],
  todayStr: string
): WeeklyReviewSummary {
  const weekStartStr = addDaysToDateString(todayStr, -6);
  const nextWeekEndStr = addDaysToDateString(todayStr, 7);

  const activeTasks = tasks.filter((t) => !t.deleted_at && !t.archived_at);

  const completedThisWeek = activeTasks
    .filter(
      (t) =>
        t.status === "completed" &&
        t.completed_at !== null &&
        t.completed_at.slice(0, 10) >= weekStartStr &&
        t.completed_at.slice(0, 10) <= todayStr
    )
    .sort((a, b) =>
      (b.completed_at ?? "").localeCompare(a.completed_at ?? "")
    );

  const unfinishedTasks = activeTasks
    .filter(
      (t) =>
        t.status === "pending" &&
        t.scheduled_date !== null &&
        t.scheduled_date <= todayStr
    )
    .sort((a, b) =>
      (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? "")
    );

  const goalsWithProgress = goals
    .filter((g) => !g.deleted_at && g.status === "active")
    .map((goal) => ({
      goal,
      progress: calculateGoalProgress(goal.id, milestones, tasks),
    }));

  const nextWeekPriorities = activeTasks
    .filter(
      (t) =>
        t.status === "pending" &&
        t.scheduled_date !== null &&
        t.scheduled_date > todayStr &&
        t.scheduled_date <= nextWeekEndStr
    )
    .sort((a, b) =>
      (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? "")
    );

  return {
    completedThisWeek,
    unfinishedTasks,
    goalsWithProgress,
    nextWeekPriorities,
  };
}
