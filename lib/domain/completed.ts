import { format } from "date-fns";
import type { Goal, Milestone, Task } from "@/types";
import { addDaysToDateString, getTodayDateString } from "./dates";
import { sortMilestones } from "./goals";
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

const TOPIC_PREFIX = "topic:";

export const isTopicEntry = (task: Task) => task.id.startsWith(TOPIC_PREFIX);

function topicEntry(m: Milestone): Task {
  return {
    id: `${TOPIC_PREFIX}${m.id}`,
    user_id: m.user_id,
    title: m.title,
    description: null,
    scheduled_date: null,
    scheduled_time: null,
    duration_minutes: null,
    priority: "medium",
    category_id: null,
    status: m.completed ? "completed" : "pending",
    completed_at: m.completed ? (m.completed_at ?? m.updated_at) : null,
    goal_id: m.goal_id,
    milestone_id: m.id,
    google_event_id: null,
    notes: null,
    archived_at: null,
    created_at: m.created_at,
    updated_at: m.updated_at,
    deleted_at: null,
  };
}

/**
 * Completed tasks plus goal topics ticked off directly, shaped as tasks so the
 * same lists and counts can show them. A topic finished through a task is
 * already represented by that task.
 */
export function completedItems(
  tasks: Task[],
  milestones: Milestone[],
  goals: Goal[]
): Task[] {
  const done = completedTasks(tasks);
  const covered = new Set(done.map((t) => t.milestone_id));
  const liveGoals = new Set(goals.filter((g) => !g.deleted_at).map((g) => g.id));

  const topics = milestones
    .filter(
      (m) =>
        m.completed &&
        !m.deleted_at &&
        liveGoals.has(m.goal_id) &&
        !covered.has(m.id)
    )
    .map((m) => topicEntry(m));

  const at = (t: Task) => t.completed_at ?? t.updated_at;
  return [...done, ...topics].sort((a, b) => at(b).localeCompare(at(a)));
}

/**
 * Everything still to do: all pending tasks (dated first, oldest first, then
 * undated), followed by unfinished goal topics that have no task of their own.
 */
export function openItems(
  tasks: Task[],
  milestones: Milestone[],
  goals: Goal[]
): Task[] {
  const open = tasks
    .filter((t) => !t.deleted_at && !t.archived_at && t.status === "pending")
    .sort(
      (a, b) =>
        (a.scheduled_date ?? "9999").localeCompare(b.scheduled_date ?? "9999") ||
        (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99") ||
        a.created_at.localeCompare(b.created_at)
    );
  const covered = new Set(open.map((t) => t.milestone_id));

  const topics = goals
    .filter((g) => !g.deleted_at && g.status !== "archived")
    .flatMap((goal) =>
      sortMilestones(
        milestones.filter(
          (m) =>
            m.goal_id === goal.id &&
            !m.deleted_at &&
            !m.completed &&
            !covered.has(m.id)
        )
      ).map((m) => topicEntry(m))
    );

  return [...open, ...topics];
}
