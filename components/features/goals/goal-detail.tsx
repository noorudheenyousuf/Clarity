"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarClock,
  Check,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Unlink,
} from "lucide-react";
import { calculateGoalProgress, sortMilestones } from "@/lib/domain/goals";
import { formatDisplayDate } from "@/lib/domain/dates";
import { milestoneCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { GoalFormDialog } from "@/components/features/goals/goal-form-dialog";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { GoalStatus, Task } from "@/types";

interface GoalDetailProps {
  goalId: string;
}

export function GoalDetail({ goalId }: GoalDetailProps) {
  const router = useRouter();
  const {
    loading,
    goals,
    milestones,
    tasks,
    categories,
    updateGoal,
    deleteGoal,
    createMilestone,
    toggleMilestoneComplete,
    reorderMilestone,
    deleteMilestone,
    toggleTaskComplete,
    linkTaskToGoal,
  } = useClarity();

  const [editGoalOpen, setEditGoalOpen] = React.useState(false);
  const [newTaskOpen, setNewTaskOpen] = React.useState(false);
  const [newTaskMilestoneId, setNewTaskMilestoneId] = React.useState<
    string | null
  >(null);
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  const [milestoneTitle, setMilestoneTitle] = React.useState("");
  const [milestoneError, setMilestoneError] = React.useState<string | null>(
    null
  );
  const [addingMilestone, setAddingMilestone] = React.useState(false);
  const [selectedExistingTaskId, setSelectedExistingTaskId] =
    React.useState("");

  const goal = React.useMemo(
    () => goals.find((g) => g.id === goalId && !g.deleted_at) ?? null,
    [goals, goalId]
  );

  const goalMilestones = React.useMemo(
    () =>
      sortMilestones(
        milestones.filter((m) => !m.deleted_at && m.goal_id === goalId)
      ),
    [milestones, goalId]
  );

  const linkedTasks = React.useMemo(
    () =>
      tasks.filter(
        (t) => !t.deleted_at && !t.archived_at && t.goal_id === goalId
      ),
    [tasks, goalId]
  );

  const unlinkedPendingTasks = React.useMemo(
    () =>
      tasks.filter(
        (t) =>
          !t.deleted_at &&
          !t.archived_at &&
          t.status === "pending" &&
          t.goal_id === null
      ),
    [tasks]
  );

  const milestoneById = React.useMemo(
    () => new Map(goalMilestones.map((m) => [m.id, m])),
    [goalMilestones]
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Loading goal...
        </CardContent>
      </Card>
    );
  }

  if (!goal) {
    return (
      <Card>
        <CardContent className="space-y-3 py-10 text-center">
          <p className="text-sm font-medium">Goal not found</p>
          <Link
            href="/goals"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Goals
          </Link>
        </CardContent>
      </Card>
    );
  }

  const category = goal.category_id
    ? categories.find((c) => c.id === goal.category_id)
    : undefined;
  const progress = calculateGoalProgress(goal.id, milestones, tasks);

  async function handleAddMilestone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMilestoneError(null);
    const parsed = milestoneCreateSchema.safeParse({
      goal_id: goalId,
      title: milestoneTitle,
    });
    if (!parsed.success) {
      setMilestoneError(
        parsed.error.issues[0]?.message ?? "Milestone title is required."
      );
      return;
    }

    setAddingMilestone(true);
    try {
      await createMilestone(parsed.data);
      setMilestoneTitle("");
    } catch (err) {
      setMilestoneError(
        err instanceof Error ? err.message : "Failed to add milestone."
      );
    } finally {
      setAddingMilestone(false);
    }
  }

  async function handleLinkExistingTask() {
    if (!selectedExistingTaskId) return;
    await linkTaskToGoal(selectedExistingTaskId, goalId, null);
    setSelectedExistingTaskId("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/goals"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          All Goals
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Goal status"
            value={goal.status}
            onChange={(e) =>
              void updateGoal(goal.id, { status: e.target.value as GoalStatus })
            }
            className="flex min-h-[44px] rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
          >
            <option value="not_started">Not started</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>

          <Button variant="outline" onClick={() => setEditGoalOpen(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await deleteGoal(goal.id);
              router.push("/goals");
            }}
          >
            <Trash2 className="h-4 w-4 text-danger" />
            Delete
          </Button>
        </div>
      </div>

      {/* Goal Overview + Dynamic Progress */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              <BidiText text={goal.title} />
            </h1>
            {goal.description && (
              <BidiText
                as="p"
                text={goal.description}
                className="mt-1.5 text-sm text-muted-foreground"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="capitalize">
              {goal.priority} priority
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
            {goal.start_date && (
              <Badge variant="outline">
                Start: {formatDisplayDate(goal.start_date)}
              </Badge>
            )}
            {goal.target_date && (
              <Badge variant="outline">
                Target: {formatDisplayDate(goal.target_date)}
              </Badge>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Dynamic Progress</span>
              <span className="text-muted-foreground">
                {progress.completedMilestones}/{progress.totalMilestones}{" "}
                milestones · {progress.completedTasks}/{progress.totalTasks}{" "}
                tasks ({progress.percentage}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-surface"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Milestones */}
      <Card>
        <CardHeader>
          <CardTitle>Milestones</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddMilestone} className="flex gap-2" noValidate>
            <Input
              placeholder="Add a milestone..."
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              aria-label="New milestone title"
            />
            <Button type="submit" disabled={addingMilestone}>
              {addingMilestone ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add
            </Button>
          </form>
          {milestoneError && (
            <p className="text-xs text-danger">{milestoneError}</p>
          )}

          {goalMilestones.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No milestones yet. Add milestones to track key checkpoints.
            </p>
          ) : (
            <ul className="space-y-2">
              {goalMilestones.map((m, idx) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle p-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleMilestoneComplete(m)}
                      aria-label={
                        m.completed
                          ? `Mark milestone "${m.title}" incomplete`
                          : `Complete milestone "${m.title}"`
                      }
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        m.completed
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-transparent hover:border-primary"
                      )}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <BidiText
                      text={m.title}
                      className={cn(
                        "text-sm font-medium",
                        m.completed && "text-muted-foreground line-through"
                      )}
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNewTaskMilestoneId(m.id);
                        setNewTaskOpen(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Task
                    </Button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void reorderMilestone(m.id, "up", goal.id)}
                      aria-label={`Move "${m.title}" up`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === goalMilestones.length - 1}
                      onClick={() =>
                        void reorderMilestone(m.id, "down", goal.id)
                      }
                      aria-label={`Move "${m.title}" down`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteMilestone(m.id)}
                      aria-label={`Delete milestone "${m.title}"`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Related Tasks */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Goal Tasks ({linkedTasks.length})</CardTitle>
          <Button
            size="sm"
            onClick={() => {
              setNewTaskMilestoneId(null);
              setNewTaskOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Task in Goal
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {unlinkedPendingTasks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Select existing task to link"
                value={selectedExistingTaskId}
                onChange={(e) => setSelectedExistingTaskId(e.target.value)}
                className="flex min-h-[44px] flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              >
                <option value="">Link an existing unlinked task...</option>
                {unlinkedPendingTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                disabled={!selectedExistingTaskId}
                onClick={() => void handleLinkExistingTask()}
              >
                <Link2 className="h-4 w-4" />
                Link task
              </Button>
            </div>
          )}

          {linkedTasks.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No tasks linked to this goal yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {linkedTasks.map((task) => {
                const isDone = task.status === "completed";
                const ms = task.milestone_id
                  ? milestoneById.get(task.milestone_id)
                  : undefined;

                return (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-subtle p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void toggleTaskComplete(task)}
                        aria-label={
                          isDone
                            ? `Mark "${task.title}" pending`
                            : `Complete "${task.title}"`
                        }
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                          isDone
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-transparent hover:border-primary"
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <div className="min-w-0">
                        <BidiText
                          as="p"
                          text={task.title}
                          className={cn(
                            "text-sm font-medium",
                            isDone && "text-muted-foreground line-through"
                          )}
                        />
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Badge variant="outline" className="text-[11px]">
                            {task.scheduled_date
                              ? formatDisplayDate(task.scheduled_date)
                              : "Unscheduled"}
                          </Badge>
                          {ms && (
                            <Badge variant="outline" className="text-[11px]">
                              {ms.title}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReschedulingTask(task)}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Schedule
                      </Button>
                      <button
                        type="button"
                        onClick={() => void linkTaskToGoal(task.id, null, null)}
                        aria-label={`Unlink "${task.title}" from goal`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        <Unlink className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <GoalFormDialog
        open={editGoalOpen}
        onClose={() => setEditGoalOpen(false)}
        goal={goal}
      />

      <TaskFormDialog
        open={newTaskOpen}
        onClose={() => {
          setNewTaskOpen(false);
          setNewTaskMilestoneId(null);
        }}
        defaultGoalId={goal.id}
        defaultMilestoneId={newTaskMilestoneId}
      />

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
