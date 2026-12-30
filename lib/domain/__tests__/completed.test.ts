import { describe, expect, it } from "vitest";
import {
  completedCounts,
  completedDay,
  completedGroupLabel,
  completedItems,
  openItems,
} from "../completed";
import type { Goal, Milestone, Task } from "@/types";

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

  it("adds topics ticked directly, without counting one twice", () => {
    const topic = (id: string, completed = true) =>
      ({
        id,
        goal_id: "g",
        completed,
        completed_at: "2026-12-30T10:00:00Z",
        deleted_at: null,
      }) as Milestone;
    const items = completedItems(
      [
        task("t", {
          status: "completed",
          milestone_id: "viaTask",
          completed_at: "2026-12-29T10:00:00Z",
        }),
      ],
      [topic("viaTask"), topic("direct"), topic("open", false)],
      [{ id: "g", deleted_at: null } as Goal]
    );
    expect(items.map((i) => i.id)).toEqual(["topic:direct", "t"]);
  });

  it("lists every open task, then goal topics without a task", () => {
    const topic = (id: string, completed = false) =>
      ({ id, goal_id: "g", completed, order: 0, created_at: id }) as Milestone;
    const list = openItems(
      [
        task("undated", {}),
        task("later", { scheduled_date: "2027-01-05" }),
        task("picked", {
          scheduled_date: "2026-12-30",
          goal_id: "g",
          milestone_id: "m1",
        }),
        task("done", { status: "completed" }),
      ],
      [topic("m1"), topic("m2"), topic("m3", true)],
      [{ id: "g", status: "active" } as Goal]
    );
    expect(list.map((t) => t.id)).toEqual([
      "picked",
      "later",
      "undated",
      "topic:m2",
    ]);
  });
});
