import { describe, expect, it } from "vitest";
import { applyGoalOrder, moveGoal } from "../goal-order";
import type { Goal } from "@/types";

const goals = ["new", "a", "b", "c"].map((id) => ({ id }) as Goal);

describe("goal order", () => {
  it("follows the saved order and keeps unplaced goals on top", () => {
    expect(applyGoalOrder(goals, ["c", "a", "b"]).map((g) => g.id)).toEqual([
      "new",
      "c",
      "a",
      "b",
    ]);
  });

  it("moves within the shown goals only", () => {
    expect(moveGoal(["a", "done", "b", "c"], ["a", "b", "c"], "c", "a")).toEqual(
      ["c", "done", "a", "b"]
    );
  });
});
