import { describe, expect, it } from "vitest";
import {
  completedCounts,
  completedDay,
  completedGroupLabel,
  openLooseTasks,
} from "../completed";
import type { Task } from "@/types";

const task = (id: string, extra: Partial<Task>) =>
  ({
    id,
    status: "pending",
    scheduled_date: null,
    scheduled_time: null,
    goal_id: null,
    milestone_id: null,
    deleted_at: null,
    archived_at: null,
    created_at: id,
    ...extra,
  }) as Task;

describe("completed tasks", () => {
  it("uses the day in the user's timezone", () => {
    const done = task("a", { completed_at: "2026-12-30T20:00:00Z" });
    expect(completedDay(done, "Asia/Kolkata")).toBe("2026-12-31");
  });

  it("counts this week, this month and all time", () => {
    const days = ["2026-12-30", "2026-12-27", "2026-12-26", "2026-11-30"];
    expect(completedCounts(days, "2026-12-30")).toEqual({
      week: 2,
      month: 3,
      total: 4,
    });
  });

  it("labels recent days, then months", () => {
    expect(completedGroupLabel("2026-12-29", "2026-12-30")).toBe("Yesterday");
    expect(completedGroupLabel("2026-11-02", "2026-12-30")).toBe("November 2026");
  });

  it("lists open tasks without a goal, undated last", () => {
    const list = openLooseTasks([
      task("undated", {}),
      task("later", { scheduled_date: "2027-01-05" }),
      task("goal", { goal_id: "g" }),
      task("done", { status: "completed" }),
      task("missed", { scheduled_date: "2026-12-01" }),
    ]);
    expect(list.map((t) => t.id)).toEqual(["missed", "later", "undated"]);
  });
});
