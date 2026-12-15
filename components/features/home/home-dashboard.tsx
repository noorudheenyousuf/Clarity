"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronRight,
  Loader2,
  Plus,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { addDaysToDateString } from "@/lib/domain/dates";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { filterTasksByView, getTodayProgress } from "@/lib/domain/tasks";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Task } from "@/types";

function formatHeroDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return format(new Date(y, m - 1, d), "EEEE, MMMM d");
}

export function HomeDashboard() {
  const {
    loading,
    error,
    goals,
    milestones,
    tasks,
    todayStr,
    createTask,
    toggleTaskComplete,
    rescheduleTask,
    deleteTask,
    updateGoal,
  } = useClarity();

  const [todayInput, setTodayInput] = React.useState("");
  const [tomorrowInput, setTomorrowInput] = React.useState("");
  const [addingToday, setAddingToday] = React.useState(false);
  const [addingTomorrow, setAddingTomorrow] = React.useState(false);
  const [inlineError, setInlineError] = React.useState<string | null>(null);
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  const tomorrowStr = React.useMemo(
    () => addDaysToDateString(todayStr, 1),
    [todayStr]
  );

  const todayTasks = React.useMemo(
    () => filterTasksByView(tasks, "today", todayStr),
    [tasks, todayStr]
  );

  const tomorrowTasks = React.useMemo(
    () => filterTasksByView(tasks, "tomorrow", todayStr),
    [tasks, todayStr]
  );

  const overdueTasks = React.useMemo(
    () => filterTasksByView(tasks, "overdue", todayStr),
    [tasks, todayStr]
  );

  const activeGoals = React.useMemo(
    () => goals.filter((g) => !g.deleted_at && g.status === "active").slice(0, 3),
    [goals]
  );

  const progress = React.useMemo(
    () => getTodayProgress(tasks, todayStr),
    [tasks, todayStr]
  );

  const heroHeadline =
    progress.total === 0
      ? "A clear day"
      : progress.completed === progress.total
        ? "All clear for today"
        : `${progress.completed} of ${progress.total} done`;

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (progress.percentage / 100) * ringCircumference;

  async function handleQuickAdd(
    e: React.FormEvent<HTMLFormElement>,
    target: "today" | "tomorrow"
  ) {
    e.preventDefault();
    setInlineError(null);
    const raw = target === "today" ? todayInput : tomorrowInput;
    const title = raw.trim();
    if (!title) return;

    if (target === "today") setAddingToday(true);
    else setAddingTomorrow(true);

    try {
      await createTask({
        title,
        scheduled_date: target === "today" ? todayStr : tomorrowStr,
        priority: "medium",
      });
      if (target === "today") setTodayInput("");
      else setTomorrowInput("");
    } catch (err) {
      setInlineError(
        err instanceof Error ? err.message : "Could not save task."
      );
    } finally {
      if (target === "today") setAddingToday(false);
      else setAddingTomorrow(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Blue Hero Status Card */}
      <div className="flex items-center justify-between gap-4 rounded-2xl bg-primary px-5 py-5 text-primary-foreground">
        <div>
          <p className="text-xs font-medium text-primary-foreground/85">
            {formatHeroDate(todayStr)}
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight">
            {heroHeadline}
          </p>
        </div>

        <svg
          width="56"
          height="56"
          viewBox="0 0 56 56"
          aria-label={`Today's progress: ${progress.percentage}%`}
          className="shrink-0 -rotate-90"
        >
          <circle
            cx="28"
            cy="28"
            r={ringRadius}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="5"
          />
          <circle
            cx="28"
            cy="28"
            r={ringRadius}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
          />
        </svg>
      </div>

      {inlineError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
        >
          {inlineError}
        </p>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading your day...
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-danger">
            {error}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Overdue Banner (only if overdue > 0) */}
          {overdueTasks.length > 0 && (
            <Card className="border-warning/30">
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-warning">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Overdue ({overdueTasks.length})</span>
                </div>
                <ul className="space-y-2">
                  {overdueTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle px-3 py-2"
                    >
                      <BidiText
                        text={task.title}
                        className="truncate text-sm font-medium"
                      />
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void rescheduleTask(task, todayStr)}
                        >
                          Move to Today
                        </Button>
                        <button
                          type="button"
                          onClick={() => setReschedulingTask(task)}
                          aria-label={`Reschedule "${task.title}"`}
                          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-muted-foreground hover:bg-surface"
                        >
                          <CalendarClock className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* TODAY'S FOCUS GOALS Card */}
          {activeGoals.length > 0 && (
            <Card>
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Target className="h-3.5 w-3.5 text-primary" />
                    <span>TODAY&apos;S FOCUS GOALS</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Long-term goals you&apos;re working on today
                  </p>
                </div>

                <div className="divide-y divide-border">
                  {activeGoals.map((goal) => {
                    const gProg = calculateGoalProgress(
                      goal.id,
                      milestones,
                      tasks
                    );
                    const totalSteps =
                      gProg.totalMilestones + gProg.totalTasks;
                    const doneSteps =
                      gProg.completedMilestones + gProg.completedTasks;

                    return (
                      <div
                        key={goal.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                      >
                        <Link
                          href={`/goals/${goal.id}`}
                          className="flex min-w-0 flex-1 items-center gap-2.5"
                        >
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <BidiText
                              as="p"
                              text={goal.title}
                              className="truncate text-sm font-medium"
                            />
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                                <div
                                  className="h-full rounded-full bg-primary transition-all"
                                  style={{ width: `${gProg.percentage}%` }}
                                />
                              </div>
                              <span className="shrink-0 text-xs text-muted-foreground">
                                {doneSteps}/{totalSteps}
                              </span>
                            </div>
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() =>
                            void updateGoal(goal.id, { status: "paused" })
                          }
                          aria-label={`Remove "${goal.title}" from today's focus`}
                          className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* TODAY Card */}
          <Card>
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  TODAY
                </h2>
                {todayTasks.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {todayTasks.length} planned
                  </span>
                )}
              </div>

              {todayTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nothing planned yet. Add your first task below.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {todayTasks.map((task) => {
                    const done = task.status === "completed";
                    return (
                      <li
                        key={task.id}
                        className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void toggleTaskComplete(task)}
                            aria-label={
                              done
                                ? `Mark "${task.title}" pending`
                                : `Complete "${task.title}"`
                            }
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                              done
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-transparent hover:border-primary"
                            )}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>

                          <BidiText
                            text={task.title}
                            className={cn(
                              "truncate text-sm",
                              done && "text-muted-foreground line-through"
                            )}
                          />
                        </div>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setReschedulingTask(task)}
                            aria-label={`Reschedule "${task.title}"`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-primary"
                          >
                            <CalendarClock className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteTask(task.id)}
                            aria-label={`Delete "${task.title}"`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form
                onSubmit={(e) => void handleQuickAdd(e, "today")}
                className="flex items-center gap-2 pt-1"
              >
                <Input
                  placeholder="Add a task for today..."
                  value={todayInput}
                  onChange={(e) => setTodayInput(e.target.value)}
                  aria-label="Add a task for today"
                  className="bg-subtle"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={addingToday || !todayInput.trim()}
                  aria-label="Add today task"
                  className="shrink-0"
                >
                  {addingToday ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* TOMORROW Card */}
          <Card>
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  TOMORROW
                </h2>
                <span className="text-xs text-muted-foreground">
                  {tomorrowTasks.length} planned
                </span>
              </div>

              {tomorrowTasks.length > 0 && (
                <ul className="divide-y divide-border">
                  {tomorrowTasks.map((task) => {
                    const done = task.status === "completed";
                    return (
                      <li
                        key={task.id}
                        className="flex items-center justify-between gap-2 py-2.5 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void toggleTaskComplete(task)}
                            aria-label={
                              done
                                ? `Mark "${task.title}" pending`
                                : `Complete "${task.title}"`
                            }
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                              done
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-transparent hover:border-primary"
                            )}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>

                          <BidiText
                            text={task.title}
                            className={cn(
                              "truncate text-sm",
                              done && "text-muted-foreground line-through"
                            )}
                          />
                        </div>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setReschedulingTask(task)}
                            aria-label={`Reschedule "${task.title}"`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-primary"
                          >
                            <CalendarClock className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteTask(task.id)}
                            aria-label={`Delete "${task.title}"`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form
                onSubmit={(e) => void handleQuickAdd(e, "tomorrow")}
                className="flex items-center gap-2 pt-1"
              >
                <Input
                  placeholder="Add a task for tomorrow..."
                  value={tomorrowInput}
                  onChange={(e) => setTomorrowInput(e.target.value)}
                  aria-label="Add a task for tomorrow"
                  className="bg-subtle"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={addingTomorrow || !tomorrowInput.trim()}
                  aria-label="Add tomorrow task"
                  className="shrink-0"
                >
                  {addingTomorrow ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </>
      )}

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
