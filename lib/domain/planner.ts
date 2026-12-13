import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import type { Task } from "@/types";

export type PlannerView = "month" | "week" | "day";
export type TaskVisualStatus = "completed" | "overdue" | "pending";

function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

/**
 * Returns all YYYY-MM-DD cells for a Month calendar grid (Sunday-Saturday).
 */
export function getMonthGridDates(anchorDateStr: string): string[] {
  const anchor = parseDateStr(anchorDateStr);
  const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 0 });

  const dates: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(format(cursor, "yyyy-MM-dd"));
    cursor = addDays(cursor, 1);
  }
  return dates;
}

/**
 * Returns the 7 YYYY-MM-DD dates for the week containing anchorDateStr.
 */
export function getWeekDates(anchorDateStr: string): string[] {
  const anchor = parseDateStr(anchorDateStr);
  const start = startOfWeek(anchor, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, i) =>
    format(addDays(start, i), "yyyy-MM-dd")
  );
}

/**
 * Steps anchorDateStr backward or forward depending on the active PlannerView.
 */
export function navigatePlannerDate(
  anchorDateStr: string,
  view: PlannerView,
  direction: "prev" | "next"
): string {
  const anchor = parseDateStr(anchorDateStr);
  const next =
    view === "month"
      ? direction === "next"
        ? addMonths(anchor, 1)
        : subMonths(anchor, 1)
      : view === "week"
        ? direction === "next"
          ? addWeeks(anchor, 1)
          : subWeeks(anchor, 1)
        : direction === "next"
          ? addDays(anchor, 1)
          : subDays(anchor, 1);

  return format(next, "yyyy-MM-dd");
}

/**
 * Formats the Planner header label for Month, Week, or Day.
 */
export function getPlannerHeaderLabel(
  anchorDateStr: string,
  view: PlannerView
): string {
  const anchor = parseDateStr(anchorDateStr);
  if (view === "month") return format(anchor, "MMMM yyyy");
  if (view === "day") return format(anchor, "EEEE, MMM d, yyyy");
  const start = startOfWeek(anchor, { weekStartsOn: 0 });
  const end = endOfWeek(anchor, { weekStartsOn: 0 });
  return `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`;
}

/**
 * Returns distinct visual status for a task relative to todayStr.
 */
export function getTaskVisualStatus(
  task: Task,
  todayStr: string
): TaskVisualStatus {
  if (task.status === "completed") return "completed";
  if (task.scheduled_date && task.scheduled_date < todayStr) return "overdue";
  return "pending";
}

/**
 * Groups active non-deleted, non-archived tasks by scheduled_date (YYYY-MM-DD).
 */
export function groupTasksByDate(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    if (task.deleted_at || task.archived_at || !task.scheduled_date) continue;
    const list = map.get(task.scheduled_date) ?? [];
    list.push(task);
    map.set(task.scheduled_date, list);
  }
  return map;
}
