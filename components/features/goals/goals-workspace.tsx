"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  FolderCog,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { formatDisplayDate } from "@/lib/domain/dates";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { GoalFormDialog } from "@/components/features/goals/goal-form-dialog";
import { CategoryManagerDialog } from "@/components/features/goals/category-manager-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Goal, GoalStatus } from "@/types";

const STATUS_TABS: ReadonlyArray<{ id: GoalStatus | "all"; label: string }> = [
  { id: "active", label: "Active" },
  { id: "not_started", label: "Not started" },
  { id: "paused", label: "Paused" },
  { id: "completed", label: "Completed" },
  { id: "archived", label: "Archived" },
  { id: "all", label: "All" },
];

export function GoalsWorkspace() {
  const {
    loading,
    error,
    goals,
    milestones,
    tasks,
    categories,
    archiveGoal,
    deleteGoal,
  } = useClarity();

  const [statusFilter, setStatusFilter] = React.useState<GoalStatus | "all">(
    "active"
  );
  const [goalFormOpen, setGoalFormOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<Goal | null>(null);
  const [categoryOpen, setCategoryOpen] = React.useState(false);

  const categoryById = React.useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const activeGoals = React.useMemo(
    () => goals.filter((g) => !g.deleted_at),
    [goals]
  );

  const visibleGoals = React.useMemo(() => {
    if (statusFilter === "all") {
      return activeGoals.filter((g) => g.status !== "archived");
    }
    return activeGoals.filter((g) => g.status === statusFilter);
  }, [activeGoals, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Goals</h1>
          <p className="text-sm text-muted-foreground">
            Long-term direction with milestones and dynamically computed
            progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setCategoryOpen(true)}>
            <FolderCog className="h-4 w-4" />
            Categories
          </Button>
          <Button
            onClick={() => {
              setEditingGoal(null);
              setGoalFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Goal
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Goal status filter"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 items-center rounded-xl border px-3.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-surface"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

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
            <p className="text-sm font-medium">No goals in this view</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a goal to break it into milestones and linked tasks.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleGoals.map((goal) => {
            const category = goal.category_id
              ? categoryById.get(goal.category_id)
              : undefined;
            const progress = calculateGoalProgress(goal.id, milestones, tasks);

            return (
              <Card key={goal.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/goals/${goal.id}`}
                        className="group inline-flex items-center gap-1.5 text-base font-semibold hover:text-primary"
                      >
                        <BidiText text={goal.title} />
                        <ArrowRight className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      {goal.description && (
                        <BidiText
                          as="p"
                          text={goal.description}
                          className="mt-1 line-clamp-2 text-xs text-muted-foreground"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal);
                          setGoalFormOpen(true);
                        }}
                        aria-label={`Edit goal "${goal.title}"`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {goal.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() => void archiveGoal(goal.id)}
                          aria-label={`Archive goal "${goal.title}"`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteGoal(goal.id)}
                        aria-label={`Delete goal "${goal.title}"`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default" className="capitalize">
                      {goal.status.replace("_", " ")}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      {goal.priority}
                    </Badge>
                    {category && (
                      <Badge variant="outline" className="gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                        {category.name}
                      </Badge>
                    )}
                    {goal.target_date && (
                      <Badge variant="outline">
                        Target: {formatDisplayDate(goal.target_date)}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {progress.completedMilestones}/{progress.totalMilestones}{" "}
                        milestones · {progress.completedTasks}/
                        {progress.totalTasks} tasks
                      </span>
                      <span className="font-medium text-foreground">
                        {progress.percentage}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={progress.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${goal.title} progress`}
                      className="h-2 w-full overflow-hidden rounded-full bg-surface"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <GoalFormDialog
        open={goalFormOpen}
        onClose={() => {
          setGoalFormOpen(false);
          setEditingGoal(null);
        }}
        goal={editingGoal}
      />

      <CategoryManagerDialog
        open={categoryOpen}
        onClose={() => setCategoryOpen(false)}
      />
    </div>
  );
}
