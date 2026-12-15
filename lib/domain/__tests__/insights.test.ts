import { describe, expect, it } from "vitest";
import {
  getCompletionSeries,
  getHabitConsistencySummary,
  getRescheduleTrendSeries,
  getWeeklyReviewSummary,
} from "../insights";
import type { Goal, Habit, HabitCompletion, Task, TaskReschedule } from "@/types";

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
    goal_id: null,
    milestone_id: null,
    google_event_id: null,
    notes: null,
    archived_at: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}

describe("insights domain helpers", () => {
  const todayStr = "2026-12-15";

  it("computes daily, weekly, and monthly completion buckets", () => {
    const tasks = [
      makeTask({
        id: "t-1",
        status: "completed",
        completed_at: "2026-12-15T10:00:00Z",
      }),
      makeTask({
        id: "t-2",
        status: "completed",
        completed_at: "2026-12-15T11:00:00Z",
      }),
    ];

    const daily = getCompletionSeries(tasks, todayStr, "daily");
    expect(daily).toHaveLength(14);
    expect(daily[13]?.count).toBe(2);

    const weekly = getCompletionSeries(tasks, todayStr, "weekly");
    expect(weekly).toHaveLength(8);
    expect(weekly[7]?.count).toBe(2);

    const monthly = getCompletionSeries(tasks, todayStr, "monthly");
    expect(monthly).toHaveLength(6);
    expect(monthly[5]?.count).toBe(2);
  });

  it("computes reschedule trends and habit consistency", () => {
    const reschedules: TaskReschedule[] = [
      {
        id: "r-1",
        user_id: "u-1",
        task_id: "t-1",
        from_date: "2026-12-14",
        to_date: "2026-12-15",
        at: "2026-12-15T09:00:00Z",
        created_at: "2026-12-15T09:00:00Z",
        updated_at: "2026-12-15T09:00:00Z",
        deleted_at: null,
      },
    ];
    const trend = getRescheduleTrendSeries(reschedules, todayStr);
    expect(trend[13]?.count).toBe(1);

    const habits: Habit[] = [
      {
        id: "h-1",
        user_id: "u-1",
        title: "Read",
        recurrence: "daily",
        custom_days: null,
        start_date: "2026-12-01",
        archived: false,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        deleted_at: null,
      },
    ];
    const completions: HabitCompletion[] = [
      {
        id: "hc-1",
        user_id: "u-1",
        habit_id: "h-1",
        date: "2026-12-15",
        created_at: "2026-12-15T08:00:00Z",
        updated_at: "2026-12-15T08:00:00Z",
        deleted_at: null,
      },
    ];

    expect(getHabitConsistencySummary(habits, completions, todayStr)).toEqual({
      dueCount: 7,
      completedCount: 1,
      percentage: 14,
    });
  });

  it("aggregates weekly review summary cleanly", () => {
    const goals: Goal[] = [
      {
        id: "g-1",
        user_id: "u-1",
        title: "Write Book",
        description: null,
        category_id: null,
        start_date: null,
        target_date: null,
        priority: "high",
        status: "active",
        notes: null,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        deleted_at: null,
      },
    ];

    const tasks = [
      makeTask({
        id: "done-1",
        status: "completed",
        completed_at: "2026-12-14T10:00:00Z",
      }),
      makeTask({
        id: "overdue-1",
        status: "pending",
        scheduled_date: "2026-12-13",
      }),
      makeTask({
        id: "next-1",
        status: "pending",
        scheduled_date: "2026-12-18",
      }),
    ];

    const review = getWeeklyReviewSummary(tasks, goals, [], todayStr);
    expect(review.completedThisWeek.map((t) => t.id)).toEqual(["done-1"]);
    expect(review.unfinishedTasks.map((t) => t.id)).toEqual(["overdue-1"]);
    expect(review.nextWeekPriorities.map((t) => t.id)).toEqual(["next-1"]);
    expect(review.goalsWithProgress).toHaveLength(1);
  });
});
