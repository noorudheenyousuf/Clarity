"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronRight, Plus, Target } from "lucide-react";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { formatDisplayDate } from "@/lib/domain/dates";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { GoalFormDialog } from "@/components/features/goals/goal-form-dialog";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Goal, Task } from "@/types";

export function GoalsWorkspace() {
  const {
    loading,
    error,
    goals,
    milestones,
    tasks,
    toggleTaskComplete,
  } = useClarity();
  const [expandedGoalId, setExpandedGoalId] = React.useState<string | null>(
    null
  );
  const [createGoalOpen, setCreateGoalOpen] = React.useState(false);
  const [taskGoalId, setTaskGoalId] = React.useState<string | null>(null);

  const visibleGoals = React.useMemo(
    () => goals.filter((goal) => !goal.deleted_at && goal.status !== "archived"),
    [goals]
  );
  const tasksByGoal = React.useMemo(() => {
    const result = new Map<string, Task[]>();
    for (const task of tasks) {
      if (task.deleted_at || task.archived_at || !task.goal_id) continue;
      const goalTasks = result.get(task.goal_id) ?? [];
      goalTasks.push(task);
      result.set(task.goal_id, goalTasks);
    }
    return result;
  }, [tasks]);

  function renderGoal(goal: Goal) {
    const progress = calculateGoalProgress(goal.id, milestones, tasks);
    const goalTasks = tasksByGoal.get(goal.id) ?? [];
    const isExpanded = expandedGoalId === goal.id;

    return (
      <Card key={goal.id} className="overflow-hidden">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={`goal-tasks-${goal.id}`}
          onClick={() =>
            setExpandedGoalId(isExpanded ? null : goal.id)
          }
          className="flex min-h-[76px] w-full items-center gap-3 p-4 text-left transition-colors hover:bg-subtle"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <BidiText
              as="p"
              text={goal.title}
              className="break-words text-sm font-semibold leading-snug"
            />
            <div className="flex items-center gap-2.5">
              <div
                role="progressbar"
                aria-label={`${goal.title} progress`}
                aria-valuenow={progress.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-500"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <span className="shrink-0 text-xs font-medium text-muted-foreground">
                {progress.percentage}%
              </span>
            </div>
          </div>
          {isExpanded ? (
            <ChevronDown
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </button>

        <div
          id={`goal-tasks-${goal.id}`}
          hidden={!isExpanded}
          className="space-y-3 border-t border-border px-4 py-3"
        >
            {goalTasks.length === 0 ? (
              <p className="py-1 text-xs text-muted-foreground">
                No subtasks yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {goalTasks.map((task) => {
                  const isCompleted = task.status === "completed";
                  return (
                    <li key={task.id} className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => void toggleTaskComplete(task)}
                        aria-label={
                          isCompleted
                            ? `Mark "${task.title}" pending`
                            : `Complete "${task.title}"`
                        }
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          isCompleted
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-transparent hover:border-primary"
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <BidiText
                          as="p"
                          text={task.title}
                          className={cn(
                            "break-words text-sm leading-snug",
                            isCompleted && "text-muted-foreground line-through"
                          )}
                        />
                        {task.scheduled_date && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {formatDisplayDate(task.scheduled_date)}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTaskGoalId(goal.id)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add subtask
              </Button>
              <Link
                href={`/goals/${goal.id}`}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-medium text-primary hover:bg-surface"
              >
                Goal details
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Goals</h1>
          <p className="text-sm text-muted-foreground">
            Tap a goal to see its subtasks and progress.
          </p>
        </div>
        <Button
          size="icon"
          aria-label="Create goal"
          onClick={() => setCreateGoalOpen(true)}
        >
          <Plus className="h-5 w-5" />
        </Button>
      </header>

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
              Create a goal or convert an idea from Planner.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">{visibleGoals.map(renderGoal)}</div>
      )}

      <GoalFormDialog
        open={createGoalOpen}
        onClose={() => setCreateGoalOpen(false)}
      />
      <TaskFormDialog
        open={Boolean(taskGoalId)}
        onClose={() => setTaskGoalId(null)}
        defaultGoalId={taskGoalId}
      />
    </div>
  );
}
