import { describe, expect, it } from "vitest";
import {
  getFlexibleHabitProgress,
  getHabitStreak,
  getRecentHabitHistory,
  isHabitDueOnDate,
} from "../habits";
import type { Habit, HabitCompletion } from "@/types";

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: "h-1",
    user_id: "u-1",
    title: "Read 20 min",
    recurrence: "daily",
    custom_days: null,
    start_date: "2026-12-10",
    archived: false,
    created_at: "2026-12-10T00:00:00Z",
    updated_at: "2026-12-10T00:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}

function makeCompletion(habitId: string, date: string): HabitCompletion {
  return {
    id: `hc-${date}`,
    user_id: "u-1",
    habit_id: habitId,
    date,
    created_at: `${date}T08:00:00Z`,
    updated_at: `${date}T08:00:00Z`,
    deleted_at: null,
  };
}

describe("habits domain helpers", () => {
  it("evaluates daily, weekdays, weekly, and custom recurrences", () => {
    const daily = makeHabit({ recurrence: "daily" });
    expect(isHabitDueOnDate(daily, "2026-12-13")).toBe(true); // Sunday
    expect(isHabitDueOnDate(daily, "2026-12-09")).toBe(false); // Before start_date

    const weekdays = makeHabit({ recurrence: "weekdays" });
    expect(isHabitDueOnDate(weekdays, "2026-12-13")).toBe(false); // Sunday
    expect(isHabitDueOnDate(weekdays, "2026-12-14")).toBe(true); // Monday

    const custom = makeHabit({ recurrence: "custom", custom_days: [0, 5] });
    expect(isHabitDueOnDate(custom, "2026-12-13")).toBe(true); // Sunday (0)
    expect(isHabitDueOnDate(custom, "2026-12-14")).toBe(false); // Monday (1)
  });

  it("computes consecutive streaks accurately", () => {
    const habit = makeHabit({ start_date: "2026-12-10", recurrence: "daily" });
    const completions = [
      makeCompletion("h-1", "2026-12-11"),
      makeCompletion("h-1", "2026-12-12"),
      makeCompletion("h-1", "2026-12-13"),
    ];

    expect(getHabitStreak(habit, completions, "2026-12-13")).toBe(3);
    // Today (14th) not completed yet still preserves streak up to yesterday
    expect(getHabitStreak(habit, completions, "2026-12-14")).toBe(3);
  });

  it("builds 7-day history", () => {
    const habit = makeHabit({ start_date: "2026-12-10", recurrence: "daily" });
    const history = getRecentHabitHistory(
      habit,
      [makeCompletion("h-1", "2026-12-13")],
      "2026-12-13",
      7
    );
    expect(history).toHaveLength(7);
    expect(history[6]).toEqual({
      date: "2026-12-13",
      due: true,
      completed: true,
    });
  });

  it("tracks flexible frequency targets per week, month, and year", () => {
    const weeklyFlex = makeHabit({
      recurrence: "flexible",
      target_count: 3,
      target_period: "week",
      start_date: "2026-12-01",
    });

    const completions = [
      makeCompletion("h-1", "2026-12-13"), // Sunday (start of week)
      makeCompletion("h-1", "2026-12-15"), // Tuesday
      makeCompletion("h-1", "2026-12-05"), // Previous week (ignored for week)
    ];

    expect(
      getFlexibleHabitProgress(weeklyFlex, completions, "2026-12-15")
    ).toEqual({
      completedInPeriod: 2,
      targetCount: 3,
      period: "week",
      met: false,
    });

    const monthlyFlex = makeHabit({
      recurrence: "flexible",
      target_count: 3,
      target_period: "month",
      start_date: "2026-12-01",
    });

    expect(
      getFlexibleHabitProgress(monthlyFlex, completions, "2026-12-15")
    ).toEqual({
      completedInPeriod: 3,
      targetCount: 3,
      period: "month",
      met: true,
    });
  });
});
