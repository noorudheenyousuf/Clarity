"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { GoalFormDialog } from "@/components/features/goals/goal-form-dialog";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Goal } from "@/types";

export function GoalsWorkspace() {
  const {
    loading,
    error,
    goals,
    milestones,
    tasks,
    createGoal,
    updateGoal,
    deleteGoal,
  } = useClarity();

  const [goalTitle, setGoalTitle] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [editingGoal, setEditingGoal] = React.useState<Goal | null>(null);

  const visibleGoals = React.useMemo(
    () =>
      goals.filter((g) => !g.deleted_at && g.status !== "archived"),
    [goals]
  );

  async function handleQuickAddGoal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const trimmed = goalTitle.trim();
    if (!trimmed) return;

    setAdding(true);
    try {
      await createGoal({
        title: trimmed,
        priority: "medium",
        status: "active",
      });
      setGoalTitle("");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create goal."
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* LONG-TERM GOALS Quick-Add Card */}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              LONG-TERM GOALS
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Finish a course, write a book, build a skill — the big ones.
            </p>
          </div>

          <form onSubmit={handleQuickAddGoal} className="flex items-center gap-2">
            <Input
              placeholder="e.g. Complete Arabic–Malayalam translation..."
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              aria-label="New long-term goal"
              className="bg-subtle"
            />
            <Button
              type="submit"
              size="icon"
              disabled={adding || !goalTitle.trim()}
              aria-label="Add goal"
              className="shrink-0"
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </Button>
          </form>

          {formError && <p className="text-xs text-danger">{formError}</p>}
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading goals...
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-danger">
            {error}
          </CardContent>
        </Card>
      ) : visibleGoals.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <Target className="mx-auto mb-2 h-6 w-6 text-primary" />
            <p className="text-sm font-medium">No goals yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a long-term goal above and break it into steps.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleGoals.map((goal) => {
            const progress = calculateGoalProgress(goal.id, milestones, tasks);
            const totalSteps = progress.totalMilestones + progress.totalTasks;
            const doneSteps =
              progress.completedMilestones + progress.completedTasks;
            const isTodayFocus = goal.status === "active";

            return (
              <Card key={goal.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <Link
                    href={`/goals/${goal.id}`}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <BidiText
                        as="p"
                        text={goal.title}
                        className="truncate text-sm font-semibold"
                      />
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface sm:w-32">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${progress.percentage}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {doneSteps}/{totalSteps} steps
                        </span>
                      </div>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        void updateGoal(goal.id, {
                          status: isTodayFocus ? "paused" : "active",
                        })
                      }
                      aria-label={
                        isTodayFocus
                          ? `Remove "${goal.title}" from Today`
                          : `Show "${goal.title}" in Today`
                      }
                      className={cn(
                        "inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors",
                        isTodayFocus
                          ? "bg-surface text-primary"
                          : "bg-subtle text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>• Today</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingGoal(goal)}
                      aria-label={`Edit goal "${goal.title}"`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteGoal(goal.id)}
                      aria-label={`Delete goal "${goal.title}"`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <GoalFormDialog
        open={Boolean(editingGoal)}
        onClose={() => setEditingGoal(null)}
        goal={editingGoal}
      />
    </div>
  );
}
