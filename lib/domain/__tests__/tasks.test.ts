import { describe, expect, it } from "vitest";
import {
  applyTaskFilters,
  filterTasksByView,
  getTodayProgress,
} from "../tasks";
import type { Task } from "@/types";

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "t-1",
    user_id: "u-1",
    title: "Sample task",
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
    created_at: "2026-12-13T08:00:00Z",
    updated_at: "2026-12-13T08:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}

describe("filterTasksByView", () => {
  const todayStr = "2026-12-13";
  const tasks: Task[] = [
    makeTask({ id: "today-1", scheduled_date: "2026-12-13", priority: "low" }),
    makeTask({
      id: "today-2",
      scheduled_date: "2026-12-13",
      priority: "high",
      status: "completed",
      completed_at: "2026-12-13T10:00:00Z",
    }),
    makeTask({ id: "tomorrow-1", scheduled_date: "2026-12-14" }),
    makeTask({ id: "overdue-1", scheduled_date: "2026-12-11" }),
    makeTask({
      id: "goal-unscheduled",
      scheduled_date: null,
      goal_id: "g-1",
    }),
    makeTask({
      id: "deleted-1",
      scheduled_date: "2026-12-13",
      deleted_at: "2026-12-13T09:00:00Z",
    }),
  ];

  it("shows only tasks explicitly scheduled for today in Today view", () => {
    const today = filterTasksByView(tasks, "today", todayStr);
    expect(today.map((t) => t.id)).toEqual(["today-2", "today-1"]);
  });

  it("keeps overdue pending tasks visible in Overdue view", () => {
    const overdue = filterTasksByView(tasks, "overdue", todayStr);
    expect(overdue.map((t) => t.id)).toEqual(["overdue-1"]);
  });

  it("shows tomorrow and upcoming tasks accurately", () => {
    expect(
      filterTasksByView(tasks, "tomorrow", todayStr).map((t) => t.id)
    ).toEqual(["tomorrow-1"]);
    expect(
      filterTasksByView(tasks, "upcoming", todayStr).map((t) => t.id)
    ).toEqual(["tomorrow-1"]);
  });

  it("computes today progress accurately", () => {
    expect(getTodayProgress(tasks, todayStr)).toEqual({
      total: 2,
      completed: 1,
      percentage: 50,
    });
  });

  it("applies search and priority filters", () => {
    const filtered = applyTaskFilters(tasks, {
      search: "sample",
      priority: "high",
      categoryId: "all",
    });
    expect(filtered.map((t) => t.id)).toEqual(["today-2"]);
  });
});
