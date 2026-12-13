import { describe, expect, it } from "vitest";
import { calculateGoalProgress, sortMilestones } from "../goals";
import type { Milestone, Task } from "@/types";

function makeMilestone(overrides: Partial<Milestone>): Milestone {
  return {
    id: "m-1",
    user_id: "u-1",
    goal_id: "g-1",
    title: "Milestone",
    description: null,
    completed: false,
    completed_at: null,
    order: 0,
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "t-1",
    user_id: "u-1",
    title: "Task",
    description: null,
    scheduled_date: null,
    scheduled_time: null,
    duration_minutes: null,
    priority: "medium",
    category_id: null,
    status: "pending",
    completed_at: null,
    goal_id: "g-1",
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

describe("calculateGoalProgress", () => {
  it("computes dynamic progress from non-deleted milestones and linked tasks", () => {
    const milestones = [
      makeMilestone({ id: "m-1", completed: true }),
      makeMilestone({ id: "m-2", completed: false }),
      makeMilestone({
        id: "m-deleted",
        completed: true,
        deleted_at: "2026-12-11T00:00:00Z",
      }),
    ];
    const tasks = [
      makeTask({ id: "t-1", status: "completed" }),
      makeTask({ id: "t-2", status: "pending" }),
      makeTask({ id: "t-other", goal_id: "g-2", status: "completed" }),
    ];

    expect(calculateGoalProgress("g-1", milestones, tasks)).toEqual({
      percentage: 50,
      completedMilestones: 1,
      totalMilestones: 2,
      completedTasks: 1,
      totalTasks: 2,
    });
  });

  it("returns 0% when a goal has no milestones or linked tasks", () => {
    expect(calculateGoalProgress("g-empty", [], [])).toEqual({
      percentage: 0,
      completedMilestones: 0,
      totalMilestones: 0,
      completedTasks: 0,
      totalTasks: 0,
    });
  });

  it("sorts milestones by order ascending", () => {
    const sorted = sortMilestones([
      makeMilestone({ id: "m-2", order: 2 }),
      makeMilestone({ id: "m-0", order: 0 }),
      makeMilestone({ id: "m-1", order: 1 }),
    ]);
    expect(sorted.map((m) => m.id)).toEqual(["m-0", "m-1", "m-2"]);
  });
});
