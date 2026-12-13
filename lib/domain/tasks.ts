import type { Priority, Task } from "@/types";
import { addDaysToDateString } from "./dates";

export type TaskView =
  | "today"
  | "tomorrow"
  | "upcoming"
  | "overdue"
  | "all"
  | "completed";

export interface TaskFilterOptions {
  search?: string;
  priority?: Priority | "all";
  categoryId?: string | "all";
}

const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Sorts tasks by priority (high -> medium -> low), then scheduled_time, then created_at.
 */
export function sortTasksByPriority(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;

    if (a.scheduled_time && b.scheduled_time) {
      return a.scheduled_time.localeCompare(b.scheduled_time);
    }
    if (a.scheduled_time) return -1;
    if (b.scheduled_time) return 1;

    return b.created_at.localeCompare(a.created_at);
  });
}

/**
 * Filters active (non-deleted, non-archived) tasks for a given view.
 * Rule 1: Today's Tasks shows ONLY tasks explicitly scheduled for today.
 * Rule 2: Overdue tasks stay visible until completed, rescheduled, or archived.
 */
export function filterTasksByView(
  tasks: Task[],
  view: TaskView,
  todayStr: string
): Task[] {
  const active = tasks.filter((t) => !t.deleted_at && !t.archived_at);
  const tomorrowStr = addDaysToDateString(todayStr, 1);

  switch (view) {
    case "today":
      return sortTasksByPriority(
        active.filter((t) => t.scheduled_date === todayStr)
      );
    case "tomorrow":
      return sortTasksByPriority(
        active.filter(
          (t) => t.status === "pending" && t.scheduled_date === tomorrowStr
        )
      );
    case "upcoming":
      return sortTasksByPriority(
        active.filter(
          (t) =>
            t.status === "pending" &&
            t.scheduled_date !== null &&
            t.scheduled_date > todayStr
        )
      );
    case "overdue":
      return sortTasksByPriority(
        active.filter(
          (t) =>
            t.status === "pending" &&
            t.scheduled_date !== null &&
            t.scheduled_date < todayStr
        )
      );
    case "completed":
      return [...active]
        .filter((t) => t.status === "completed")
        .sort((a, b) =>
          (b.completed_at ?? b.updated_at).localeCompare(
            a.completed_at ?? a.updated_at
          )
        );
    case "all":
    default:
      return sortTasksByPriority(active.filter((t) => t.status === "pending"));
  }
}

/**
 * Applies search, priority, and category filters on top of a task list.
 */
export function applyTaskFilters(
  tasks: Task[],
  filters: TaskFilterOptions
): Task[] {
  const query = filters.search?.trim().toLowerCase() ?? "";

  return tasks.filter((task) => {
    if (filters.priority && filters.priority !== "all") {
      if (task.priority !== filters.priority) return false;
    }
    if (filters.categoryId && filters.categoryId !== "all") {
      if (task.category_id !== filters.categoryId) return false;
    }
    if (query) {
      const haystack = [task.title, task.description ?? "", task.notes ?? ""]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Computes Today's progress metrics (completed / total scheduled for today).
 */
export function getTodayProgress(tasks: Task[], todayStr: string): {
  total: number;
  completed: number;
  percentage: number;
} {
  const todayTasks = filterTasksByView(tasks, "today", todayStr);
  const total = todayTasks.length;
  const completed = todayTasks.filter((t) => t.status === "completed").length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percentage };
}
