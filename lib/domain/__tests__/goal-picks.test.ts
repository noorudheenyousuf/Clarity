import { describe, expect, it } from "vitest";
import { pickGoalTopics } from "../goal-picks";
import type { Goal, Milestone, Task } from "@/types";

const goal = (id: string, extra: Partial<Goal> = {}) =>
  ({ id, status: "active", created_at: id, deleted_at: null, ...extra }) as Goal;
const topic = (id: string, goalId: string, order: number, completed = false) =>
  ({
    id,
    goal_id: goalId,
    order,
    completed,
    created_at: id,
    deleted_at: null,
  }) as Milestone;
const task = (milestoneId: string, date: string | null) =>
  ({
    id: `t-${milestoneId}`,
    milestone_id: milestoneId,
    status: "pending",
    scheduled_date: date,
    completed_at: null,
    deleted_at: null,
    archived_at: null,
  }) as Task;

const base = {
  todayStr: "2026-12-30",
  goals: [goal("a"), goal("b"), goal("c", { status: "paused" })],
  milestones: [
    topic("a1", "a", 0, true),
    topic("a2", "a", 1),
    topic("a3", "a", 2),
    topic("b1", "b", 0),
    topic("c1", "c", 0),
  ],
  tasks: [] as Task[],
};
const ids = (p: ReturnType<typeof pickGoalTopics>) => p.map((x) => x.topic.id);

describe("pickGoalTopics", () => {
  it("takes the next topic of each active goal, then goes round again", () => {
    expect(ids(pickGoalTopics(base))).toEqual(["a2", "b1", "a3"]);
  });

  it("follows the saved goal order", () => {
    expect(ids(pickGoalTopics({ ...base, goalOrder: ["b", "a"] }))).toEqual([
      "b1",
      "a2",
      "a3",
    ]);
  });

  it("skips planned topics and reuses a missed task", () => {
    const picks = pickGoalTopics({
      ...base,
      tasks: [task("a2", "2026-12-31"), task("b1", "2026-12-01")],
    });
    expect(ids(picks)).toEqual(["a3", "b1"]);
    expect(picks[1]?.existingTask?.id).toBe("t-b1");
  });

  it("honours exclusions", () => {
    expect(ids(pickGoalTopics({ ...base, excludeTopicIds: ["a2", "b1"] }))).toEqual([
      "a3",
    ]);
  });
});
