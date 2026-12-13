import type { Milestone, Task } from "@/types";

export interface GoalProgress {
  percentage: number;
  completedMilestones: number;
  totalMilestones: number;
  completedTasks: number;
  totalTasks: number;
}

/**
 * Dynamically calculates a Goal's progress from its non-deleted milestones
 * and non-deleted, non-archived linked tasks. Never stored as a static number.
 */
export function calculateGoalProgress(
  goalId: string,
  milestones: Milestone[],
  tasks: Task[]
): GoalProgress {
  const goalMilestones = milestones.filter(
    (m) => !m.deleted_at && m.goal_id === goalId
  );
  const goalTasks = tasks.filter(
    (t) => !t.deleted_at && !t.archived_at && t.goal_id === goalId
  );

  const totalMilestones = goalMilestones.length;
  const completedMilestones = goalMilestones.filter((m) => m.completed).length;

  const totalTasks = goalTasks.length;
  const completedTasks = goalTasks.filter(
    (t) => t.status === "completed"
  ).length;

  const totalUnits = totalMilestones + totalTasks;
  const completedUnits = completedMilestones + completedTasks;

  const percentage =
    totalUnits === 0 ? 0 : Math.round((completedUnits / totalUnits) * 100);

  return {
    percentage,
    completedMilestones,
    totalMilestones,
    completedTasks,
    totalTasks,
  };
}

/**
 * Sorts milestones by their explicit `order` ascending, then `created_at`.
 */
export function sortMilestones(milestones: Milestone[]): Milestone[] {
  return [...milestones].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.created_at.localeCompare(b.created_at);
  });
}
