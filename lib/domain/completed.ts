import { format } from "date-fns";
import type { Task } from "@/types";
import { addDaysToDateString, getTodayDateString } from "./dates";
import { getWeekDates } from "./planner";

/** The calendar day (YYYY-MM-DD, user's timezone) a task was ticked off. */
export function completedDay(task: Task, timezone?: string | null): string {
  return getTodayDateString(
    timezone,
    new Date(task.completed_at ?? task.updated_at)
  );
}

/** Completed, non-deleted tasks, newest first. */
export function completedTasks(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => !t.deleted_at && !t.archived_at && t.status === "completed")
    .sort((a, b) =>
      (b.completed_at ?? b.updated_at).localeCompare(
        a.completed_at ?? a.updated_at
      )
    );
}

export function completedCounts(days: string[], todayStr: string) {
  const weekStart = getWeekDates(todayStr)[0]!;
  return {
    week: days.filter((d) => d >= weekStart && d <= todayStr).length,
    month: days.filter((d) => d.slice(0, 7) === todayStr.slice(0, 7)).length,
    total: days.length,
  };
}

/** Today, Yesterday, then one group per month. */
export function completedGroupLabel(day: string, todayStr: string): string {
  if (day === todayStr) return "Today";
  if (day === addDaysToDateString(todayStr, -1)) return "Yesterday";
  const [y, m] = day.split("-").map(Number);
  return format(new Date(y!, m! - 1, 1), "MMMM yyyy");
}

/** Pending tasks outside goals: dated ones first (oldest first), then undated. */
export function openLooseTasks(tasks: Task[]): Task[] {
  return tasks
    .filter(
      (t) =>
        !t.deleted_at &&
        !t.archived_at &&
        t.status === "pending" &&
        !t.goal_id &&
        !t.milestone_id
    )
    .sort(
      (a, b) =>
        (a.scheduled_date ?? "9999").localeCompare(b.scheduled_date ?? "9999") ||
        (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99") ||
        a.created_at.localeCompare(b.created_at)
    );
}
