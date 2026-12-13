import { describe, expect, it } from "vitest";
import {
  getMonthGridDates,
  getTaskVisualStatus,
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
} from "../planner";
import type { Task } from "@/types";

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "t-1",
    user_id: "u-1",
    title: "Task",
    description: null,
    scheduled_date: "2026-12-13",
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

describe("planner domain helpers", () => {
  it("generates full week-aligned month grid and 7-day week", () => {
    const monthDates = getMonthGridDates("2026-12-13");
    expect(monthDates.length % 7).toBe(0);
    expect(monthDates).toContain("2026-12-01");
    expect(monthDates).toContain("2026-12-31");

    const weekDates = getWeekDates("2026-12-13");
    expect(weekDates).toHaveLength(7);
    expect(weekDates[0]).toBe("2026-12-13");
  });

  it("navigates month, week, and day forward and backward", () => {
    expect(navigatePlannerDate("2026-12-13", "day", "next")).toBe("2026-12-14");
    expect(navigatePlannerDate("2026-12-13", "week", "prev")).toBe("2026-12-06");
    expect(navigatePlannerDate("2026-12-13", "month", "next")).toBe("2027-01-13");
  });

  it("distinguishes completed, overdue, and pending statuses", () => {
    const today = "2026-12-13";
    expect(
      getTaskVisualStatus(
        makeTask({ status: "completed", scheduled_date: "2026-12-10" }),
        today
      )
    ).toBe("completed");
    expect(
      getTaskVisualStatus(
        makeTask({ status: "pending", scheduled_date: "2026-12-12" }),
        today
      )
    ).toBe("overdue");
    expect(
      getTaskVisualStatus(
        makeTask({ status: "pending", scheduled_date: "2026-12-13" }),
        today
      )
    ).toBe("pending");
  });

  it("groups active scheduled tasks by date", () => {
    const grouped = groupTasksByDate([
      makeTask({ id: "t-1", scheduled_date: "2026-12-13" }),
      makeTask({ id: "t-2", scheduled_date: "2026-12-13" }),
      makeTask({ id: "t-3", scheduled_date: null }),
    ]);
    expect(grouped.get("2026-12-13")?.map((t) => t.id)).toEqual(["t-1", "t-2"]);
    expect(grouped.size).toBe(1);
  });
});
