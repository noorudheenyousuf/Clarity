"use client";

import * as React from "react";
import { Check, Pencil, Target } from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { applyGoalOrder, moveGoal } from "@/lib/domain/goal-order";
import { sortMilestones } from "@/lib/domain/goals";
import { cn } from "@/lib/utils/cn";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { SortableGoals, SortableGoalCard } from "@/components/features/goals/sortable-goals";
import { FocusGoalSheet } from "@/components/features/goals/focus-goal-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import type { Goal, Milestone } from "@/types";

export function GoalsWorkspace() {
  const {
    loading,
    error,
    goals,
    goalOrder,
    setGoalOrder,
    milestones,
    tasks,
    todayStr,
    cardColors,
    createTask,
    updateTask,
    toggleMilestoneComplete,
  } = useClarity();
  const [tab, setTab] = React.useState<"active" | "completed">("active");
  const [orderFailed, setOrderFailed] = React.useState(false);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<Goal | null>(null);

  const visibleGoals = React.useMemo(
    () =>
      applyGoalOrder(
        goals.filter((g) => !g.deleted_at && g.status !== "archived"),
        goalOrder
      ),
    [goals, goalOrder]
  );

  const isDone = (goal: Goal) => {
    const topics = milestones.filter(
      (m) => !m.deleted_at && m.goal_id === goal.id
    );
    return (
      goal.status === "completed" ||
      (topics.length > 0 && topics.every((m) => m.completed))
    );
  };
  const activeCount = visibleGoals.filter((g) => !isDone(g)).length;
  const shownGoals = visibleGoals.filter(
    (g) => isDone(g) === (tab === "completed")
  );

  function reorder(fromId: string, toId: string) {
    setOrderFailed(false);
    void setGoalOrder(
      moveGoal(
        visibleGoals.map((g) => g.id),
        shownGoals.map((g) => g.id),
        fromId,
        toId
      )
    ).catch(() => setOrderFailed(true));
  }

  function openGoal(goal: Goal | null) {
    setEditingGoal(goal);
    setSheetOpen(true);
  }
  useAddAction(() => openGoal(null));

  const todayTaskFor = (topic: Milestone) =>
    tasks.find(
      (t) =>
        !t.deleted_at &&
        !t.archived_at &&
        t.milestone_id === topic.id &&
        t.status === "pending" &&
        t.scheduled_date === todayStr
    );

  async function addToToday(goal: Goal, topic: Milestone) {
    setAddingId(topic.id);
    try {
      const existing = tasks.find(
        (t) =>
          !t.deleted_at &&
          !t.archived_at &&
          t.milestone_id === topic.id &&
          t.status === "pending"
      );
      if (existing) {
        await updateTask(existing.id, { scheduled_date: todayStr });
      } else {
        await createTask({
          title: topic.title,
          scheduled_date: todayStr,
          priority: "medium",
          goal_id: goal.id,
          milestone_id: topic.id,
        });
      }
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="w-full min-w-0">
      <FocusHeader title="Your goals" eyebrow={`${activeCount} active`} />

      <div className="px-5 pt-5 pb-4 md:px-0">
        <div className="mb-4 flex gap-2">
          {(["active", "completed"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "min-h-[38px] rounded-full px-4 text-[13px] font-semibold capitalize",
                tab === key
                  ? "bg-accent text-white"
                  : "bg-card text-muted-foreground"
              )}
            >
              {key}
            </button>
          ))}
        </div>

        {orderFailed && (
          <p role="alert" className="mb-3 text-sm text-danger">
            Could not save the new order. Please try again.
          </p>
        )}

        {loading ? (
          <div className="focus-card py-10 text-center text-sm text-muted-foreground">
            Loading goals...
          </div>
        ) : error ? (
          <div className="focus-card py-8 text-center text-sm text-danger">
            {error}
          </div>
        ) : shownGoals.length === 0 ? (
          <div className="focus-card py-12 text-center">
            <Target className="mx-auto mb-2 h-7 w-7 text-primary" />
            <p className="text-base font-semibold">
              {tab === "active" ? "No active goals" : "Nothing completed yet"}
            </p>
            {tab === "active" && (
              <p className="mt-1 text-sm text-muted-foreground">
                Tap + to create a goal with topics.
              </p>
            )}
          </div>
        ) : (
          <SortableGoals
            ids={shownGoals.map((g) => g.id)}
            onMove={reorder}
            onDragStart={() => setExpandedId(null)}
          >
            {shownGoals.map((goal) => {
              const isOpen = expandedId === goal.id;
              const topics = sortMilestones(
                milestones.filter(
                  (m) => !m.deleted_at && m.goal_id === goal.id
                )
              );
              const total = topics.length;
              const done = topics.filter((m) => m.completed).length;
              const pct = total === 0 ? 0 : Math.round((done / total) * 100);
              const nextTopic = topics.find((m) => !m.completed);
              const color = getCardColorSpec(cardColors[goal.id]).hex;

              return (
                <SortableGoalCard key={goal.id} id={goal.id}>
                  {(handle) => (
                    <>
                  <button
                    {...handle}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : goal.id)}
                    className="block w-full touch-manipulation p-[18px] text-left select-none [-webkit-touch-callout:none]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        style={{ color, backgroundColor: `${color}1f` }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                      >
                        <Target className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <BidiText
                          as="span"
                          text={goal.title}
                          className="block text-[15px] font-semibold break-words"
                        />
                        <span className="block text-[12.5px] text-muted-foreground">
                          {done} of {total} topics
                        </span>
                      </span>
                      <span
                        style={{ color }}
                        className="text-xl font-bold tracking-tight"
                      >
                        {pct}%
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      className="mt-3.5 flex gap-1"
                    >
                      {(total ? topics : [null]).map((_, i) => (
                        <i
                          key={i}
                          style={i < done ? { backgroundColor: color } : undefined}
                          className="h-[7px] flex-1 rounded-full bg-foreground/[0.08]"
                        />
                      ))}
                    </div>

                    {!isOpen && nextTopic && (
                      <p className="mt-3 truncate text-[13px] text-muted-foreground">
                        Next:{" "}
                        <span className="font-semibold text-foreground">
                          {nextTopic.title}
                        </span>
                      </p>
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-border px-[18px] pt-2 pb-4">
                      <ul>
                        {topics.length === 0 && (
                          <li className="py-2 text-sm text-muted-foreground">
                            No topics yet
                          </li>
                        )}
                        {topics.map((topic) => (
                          <li
                            key={topic.id}
                            className="flex items-center gap-3 py-2 text-sm font-medium"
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
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2",
                                topic.completed
                                  ? "border-success bg-success text-white"
                                  : "border-check text-transparent"
                              )}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <BidiText
                              text={topic.title}
                              className={cn(
                                "min-w-0 flex-1 break-words",
                                topic.completed &&
                                  "text-muted-foreground line-through"
                              )}
                            />
                            {!topic.completed &&
                              (todayTaskFor(topic) ? (
                                <span className="shrink-0 text-[11.5px] font-semibold text-success">
                                  In Today
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={addingId !== null}
                                  onClick={() => void addToToday(goal, topic)}
                                  className="min-h-[32px] shrink-0 rounded-full bg-primary/10 px-3 text-[11.5px] font-bold text-primary disabled:opacity-50"
                                >
                                  + Today
                                </button>
                              ))}
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        onClick={() => openGoal(goal)}
                        className="mt-2 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl bg-subtle text-sm font-semibold"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit goal
                      </button>
                    </div>
                  )}
                    </>
                  )}
                </SortableGoalCard>
              );
            })}
          </SortableGoals>
        )}
      </div>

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
