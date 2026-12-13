import { describe, expect, it } from "vitest";
import { getSuggestedGoalTasks } from "../suggestions";
import type { Goal, Task } from "@/types";

function makeGoal(id: string, title: string, status: Goal["status"] = "active"): Goal {
  return {
    id,
    user_id: "u-1",
    title,
    description: null,
    category_id: null,
    start_date: null,
    target_date: null,
    priority: "medium",
    status,
    notes: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    deleted_at: null,
  };
}

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "t-1",
    user_id: "u-1",
    title: "Goal task",
    description: null,
    scheduled_date: null,
    scheduled_time: null,
    duration_minutes: null,
    priority: "medium",
    category_id: null,
    status: "pending",
    completed_at: null,
    goal_id: null,
    milestone_id: null,
    google_event_id: null,
    notes: null,
    archived_at: null,
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}

describe("getSuggestedGoalTasks", () => {
  const todayStr = "2026-12-13";
  const goals = [
    makeGoal("g-recent", "Recently Worked Goal"),
    makeGoal("g-stale", "Neglected Goal"),
    makeGoal("g-paused", "Paused Goal", "paused"),
  ];

  it("suggests unscheduled tasks from active goals, prioritizing least-recently-worked", () => {
    const tasks: Task[] = [
      makeTask({
        id: "t-recent-done",
        goal_id: "g-recent",
        status: "completed",
        completed_at: "2026-12-12T10:00:00Z",
      }),
      makeTask({ id: "t-recent-next", goal_id: "g-recent", title: "Recent next" }),
      makeTask({
        id: "t-stale-next",
        goal_id: "g-stale",
        title: "Stale next",
        duration_minutes: 20,
      }),
      makeTask({ id: "t-paused-next", goal_id: "g-paused", title: "Paused next" }),
    ];

    const suggestions = getSuggestedGoalTasks({
      tasks,
      goals,
      todayStr,
      dailyCapacity: 5,
      maxSuggestions: 2,
    });

    expect(suggestions.map((s) => s.task.id)).toEqual([
      "t-stale-next",
      "t-recent-next",
    ]);
  });

  it("returns no suggestions when today is already at or above daily capacity", () => {
    const tasks: Task[] = [
      makeTask({ id: "today-1", scheduled_date: todayStr }),
      makeTask({ id: "today-2", scheduled_date: todayStr }),
      makeTask({ id: "goal-task", goal_id: "g-stale" }),
    ];

    const suggestions = getSuggestedGoalTasks({
      tasks,
      goals,
      todayStr,
      dailyCapacity: 2,
    });

    expect(suggestions).toEqual([]);
  });
});
