import type { Goal, Milestone, Task } from "@/types";
import { filterTasksByView } from "./tasks";

export interface GoalSuggestion {
  task: Task;
  goal: Goal;
  reason: string;
}

/**
 * Suggests 1-2 unscheduled pending tasks from active goals when Today's tasks
 * are below the user's daily_task_capacity.
 * Prioritizes least-recently-worked goals, earliest incomplete milestones,
 * and shorter duration tasks when available.
 */
export function getSuggestedGoalTasks(params: {
  tasks: Task[];
  goals: Goal[];
  milestones?: Milestone[];
  todayStr: string;
  dailyCapacity: number;
  maxSuggestions?: number;
}): GoalSuggestion[] {
  const {
    tasks,
    goals,
    milestones = [],
    todayStr,
    dailyCapacity,
    maxSuggestions = 2,
  } = params;

  const todayTasks = filterTasksByView(tasks, "today", todayStr);
  if (todayTasks.length >= dailyCapacity) {
    return [];
  }

  const activeGoals = goals.filter(
    (g) => !g.deleted_at && g.status === "active"
  );
  if (activeGoals.length === 0) return [];

  const goalById = new Map<string, Goal>(activeGoals.map((g) => [g.id, g]));

  // Find last worked timestamp per active goal from completed or scheduled tasks
  const lastWorkedByGoal = new Map<string, string>();
  for (const task of tasks) {
    if (task.deleted_at || !task.goal_id || !goalById.has(task.goal_id)) {
      continue;
    }
    const activityAt = task.completed_at ?? task.scheduled_date ?? "";
    if (!activityAt) continue;
    const prev = lastWorkedByGoal.get(task.goal_id) ?? "";
    if (activityAt > prev) {
      lastWorkedByGoal.set(task.goal_id, activityAt);
    }
  }

  // Candidate tasks: pending, unscheduled, non-deleted, non-archived, linked to an active goal
  const candidates = tasks.filter(
    (t) =>
      !t.deleted_at &&
      !t.archived_at &&
      t.status === "pending" &&
      t.scheduled_date === null &&
      t.goal_id !== null &&
      goalById.has(t.goal_id)
  );

  if (candidates.length === 0) return [];

  const milestoneById = new Map<string, Milestone>(
    milestones.filter((m) => !m.deleted_at).map((m) => [m.id, m])
  );

  const sorted = [...candidates].sort((a, b) => {
    const lastA = lastWorkedByGoal.get(a.goal_id!) ?? "";
    const lastB = lastWorkedByGoal.get(b.goal_id!) ?? "";
    // Least-recently-worked goal first (empty string = never worked = highest priority)
    if (lastA !== lastB) return lastA.localeCompare(lastB);

    // Next prioritize tasks in an incomplete milestone (earliest order first)
    const msA = a.milestone_id ? milestoneById.get(a.milestone_id) : undefined;
    const msB = b.milestone_id ? milestoneById.get(b.milestone_id) : undefined;
    const orderA = msA && !msA.completed ? msA.order : Number.MAX_SAFE_INTEGER;
    const orderB = msB && !msB.completed ? msB.order : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;

    // Then prefer tasks with a defined, shorter duration (easier to fit in today)
    const durA = a.duration_minutes ?? Number.MAX_SAFE_INTEGER;
    const durB = b.duration_minutes ?? Number.MAX_SAFE_INTEGER;
    if (durA !== durB) return durA - durB;

    return a.created_at.localeCompare(b.created_at);
  });

  const remainingSlots = Math.min(
    maxSuggestions,
    dailyCapacity - todayTasks.length
  );

  const suggestions: GoalSuggestion[] = [];
  const seenGoals = new Set<string>();

  for (const task of sorted) {
    if (suggestions.length >= remainingSlots) break;
    const goal = goalById.get(task.goal_id!);
    if (!goal) continue;

    // Prefer spreading suggestions across distinct goals first
    if (seenGoals.has(goal.id) && sorted.length > remainingSlots) {
      continue;
    }
    seenGoals.add(goal.id);

    const lastWorked = lastWorkedByGoal.get(goal.id);
    const reason = !lastWorked
      ? "Not worked on yet"
      : task.duration_minutes
        ? `Fits in ${task.duration_minutes} min`
        : "Least recently worked goal";

    suggestions.push({ task, goal, reason });
  }

  return suggestions;
}
