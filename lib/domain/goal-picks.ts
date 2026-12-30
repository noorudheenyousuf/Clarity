import type { Goal, Milestone, Task } from "@/types";
import { sortMilestones } from "./goals";

export const DEFAULT_PICK_COUNT = 3;

export interface GoalPick {
  goal: Goal;
  topic: Milestone;
  /** A pending task already linked to the topic (unscheduled or missed). */
  existingTask: Task | null;
}

/**
 * Picks the next steps for an empty day: unfinished topics of active goals,
 * one per goal first (least recently worked goal first), in topic order.
 * Topics already planned for today or later are left alone.
 */
export function pickGoalTopics(params: {
  goals: Goal[];
  milestones: Milestone[];
  tasks: Task[];
  todayStr: string;
  max?: number;
  excludeTopicIds?: readonly string[];
}): GoalPick[] {
  const {
    goals,
    milestones,
    tasks,
    todayStr,
    max = DEFAULT_PICK_COUNT,
    excludeTopicIds = [],
  } = params;

  const live = tasks.filter((t) => !t.deleted_at && !t.archived_at);
  const lastWorked = (goalId: string) =>
    live.reduce((latest, t) => {
      const at = t.goal_id === goalId ? (t.completed_at ?? "") : "";
      return at > latest ? at : latest;
    }, "");

  const queues = goals
    .filter((g) => !g.deleted_at && g.status === "active")
    .sort(
      (a, b) =>
        lastWorked(a.id).localeCompare(lastWorked(b.id)) ||
        a.created_at.localeCompare(b.created_at)
    )
    .map((goal) =>
      sortMilestones(
        milestones.filter(
          (m) => !m.deleted_at && !m.completed && m.goal_id === goal.id
        )
      ).flatMap((topic): GoalPick[] => {
        if (excludeTopicIds.includes(topic.id)) return [];
        const pending = live.filter(
          (t) => t.milestone_id === topic.id && t.status === "pending"
        );
        const planned = pending.some(
          (t) => t.scheduled_date !== null && t.scheduled_date >= todayStr
        );
        if (planned) return [];
        return [{ goal, topic, existingTask: pending[0] ?? null }];
      })
    );

  const picks: GoalPick[] = [];
  for (let round = 0; picks.length < max; round++) {
    const row = queues.flatMap((q) => (q[round] ? [q[round]!] : []));
    if (row.length === 0) break;
    picks.push(...row.slice(0, max - picks.length));
  }
  return picks;
}
