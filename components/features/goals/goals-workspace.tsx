"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Check, ChevronRight, Pencil, Plus, Target } from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { sortMilestones } from "@/lib/domain/goals";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { FocusGoalSheet } from "@/components/features/goals/focus-goal-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import type { Goal } from "@/types";

export function GoalsWorkspace() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const {
    loading,
    error,
    goals,
    milestones,
    cardColors,
    toggleMilestoneComplete,
  } = useClarity();
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<Goal | null>(null);

  const visibleGoals = React.useMemo(
    () => goals.filter((g) => !g.deleted_at && g.status !== "archived"),
    [goals]
  );

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <FocusHeader title="Goals" subtitle="Small steps, big direction" />

      <div className="px-4 pt-6 pb-8 md:px-0">
        {loading ? (
          <div className="focus-card py-10 text-center text-sm text-muted-foreground">
            Loading goals...
          </div>
        ) : error ? (
          <div className="focus-card py-8 text-center text-sm text-danger">
            {error}
          </div>
        ) : visibleGoals.length === 0 ? (
          <div className="focus-card py-12 text-center">
            <Target className="mx-auto mb-2 h-7 w-7 text-primary" />
            <p className="text-base font-semibold">No goals yet</p>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Tap + to create a long-term goal with topics.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(null);
                setSheetOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(59,110,176,0.4)]"
            >
              <Plus className="h-4 w-4" />
              New goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            {visibleGoals.map((goal) => {
              const isOpen = expandedId === goal.id;
              const goalTopics = sortMilestones(
                milestones.filter(
                  (m) => !m.deleted_at && m.goal_id === goal.id
                )
              );
              const total = goalTopics.length;
              const done = goalTopics.filter((m) => m.completed).length;
              const pct = total === 0 ? 0 : Math.round((done / total) * 100);

              const colorSpec = getCardColorSpec(cardColors[goal.id]);
              const tint = isDark ? colorSpec.tintDark : colorSpec.tintLight;
              const border = isDark
                ? colorSpec.borderDark
                : colorSpec.borderLight;

              return (
                <section
                  key={goal.id}
                  style={{ backgroundColor: tint, borderColor: border }}
                  className="focus-card min-w-0 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === goal.id ? null : goal.id
                      )
                    }
                    className="block w-full p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <BidiText
                        as="span"
                        text={goal.title}
                        className="text-[17px] font-semibold leading-snug break-words"
                      />
                      <ChevronRight
                        className={cn(
                          "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
                          isOpen && "rotate-90"
                        )}
                      />
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      className="mt-3 h-3 w-full rounded-full bg-foreground/10 shadow-[inset_0_1px_2px_rgba(15,23,42,0.15)]"
                    >
                      <span
                        className="liq-bar block h-3"
                        style={{
                          width: `${Math.max(pct, 6)}%`,
                          backgroundColor: colorSpec.hex,
                        }}
                      />
                    </div>

                    {/* Left: % badge | Right: Topics x/y badge (distinct colors) */}
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-[#E6F0FC] px-2.5 py-0.5 text-xs font-semibold text-[#25497F] dark:bg-[#25344D] dark:text-[#93C5FD]">
                        {pct}%
                      </span>
                      <span className="inline-flex items-center rounded-full bg-[#FDF0DC] px-2.5 py-0.5 text-xs font-semibold text-[#A8620F] dark:bg-[#3A2812] dark:text-[#FCD34D]">
                        Topics {done}/{total}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div
                      style={{ borderColor: border }}
                      className="border-t px-4 pt-3.5 pb-4"
                    >
                      <ul className="flex flex-col gap-2.5">
                        {goalTopics.length === 0 ? (
                          <li className="text-sm text-muted-foreground">
                            No topics yet
                          </li>
                        ) : (
                          goalTopics.map((topic) => (
                            <li
                              key={topic.id}
                              className="flex items-center gap-2.5 text-[15px] leading-snug"
                            >
                              <button
                                type="button"
                                onClick={() => void toggleMilestoneComplete(topic)}
                                aria-label={
                                  topic.completed
                                    ? `Mark "${topic.title}" incomplete`
                                    : `Complete "${topic.title}"`
                                }
                                aria-pressed={topic.completed}
                                className={cn(
                                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                                  topic.completed
                                    ? "border-[#2E9E6B] bg-[#2E9E6B] text-white"
                                    : "border-[#B6C4D8] bg-card text-transparent hover:border-primary"
                                )}
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <BidiText
                                text={topic.title}
                                className={cn(
                                  topic.completed &&
                                    "text-muted-foreground line-through"
                                )}
                              />
                            </li>
                          ))
                        )}
                      </ul>

                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGoal(goal);
                            setSheetOpen(true);
                          }}
                          style={{ backgroundColor: colorSpec.hex }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(15,23,42,0.25)] transition-transform active:scale-95"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating "+" Add Goal Button */}
      <button
        type="button"
        onClick={() => {
          setEditingGoal(null);
          setSheetOpen(true);
        }}
        aria-label="Add goal"
        className="fixed right-4 bottom-24 z-30 flex h-[54px] w-[54px] items-center justify-center rounded-[18px] bg-primary text-white shadow-[0_8px_18px_rgba(59,110,176,0.5)] transition-transform hover:opacity-95 active:scale-95 md:right-8 md:bottom-8"
      >
        <Plus className="h-7 w-7" />
      </button>

      <FocusGoalSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingGoal(null);
        }}
        goal={editingGoal}
      />
    </div>
  );
}
