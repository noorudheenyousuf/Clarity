"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { formatDisplayDate, getGreeting } from "@/lib/domain/dates";
import { calculateGoalProgress } from "@/lib/domain/goals";
import {
  getFlexibleHabitProgress,
  getHabitStreak,
  isHabitDueOnDate,
} from "@/lib/domain/habits";
import { filterTasksByView, getTodayProgress } from "@/lib/domain/tasks";
import { getSuggestedGoalTasks } from "@/lib/domain/suggestions";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { TaskCard } from "@/components/features/tasks/task-card";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Task } from "@/types";

export function HomeDashboard() {
  const {
    loading,
    error,
    profile,
    categories,
    goals,
    milestones,
    tasks,
    reschedules,
    habits,
    habitCompletions,
    todayStr,
    dailyCapacity,
    toggleTaskComplete,
    rescheduleTask,
    archiveTask,
    deleteTask,
    toggleHabitCompletion,
  } = useClarity();

  const [upcomingExpanded, setUpcomingExpanded] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  const categoryById = React.useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const rescheduleCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reschedules) {
      map.set(r.task_id, (map.get(r.task_id) ?? 0) + 1);
    }
    return map;
  }, [reschedules]);

  const todayTasks = React.useMemo(
    () => filterTasksByView(tasks, "today", todayStr),
    [tasks, todayStr]
  );
  const overdueTasks = React.useMemo(
    () => filterTasksByView(tasks, "overdue", todayStr),
    [tasks, todayStr]
  );
  const upcomingTasks = React.useMemo(
    () => filterTasksByView(tasks, "upcoming", todayStr),
    [tasks, todayStr]
  );
  const progress = React.useMemo(
    () => getTodayProgress(tasks, todayStr),
    [tasks, todayStr]
  );

  const activeGoals = React.useMemo(
    () => goals.filter((g) => !g.deleted_at && g.status === "active").slice(0, 3),
    [goals]
  );

  const dueTodayHabits = React.useMemo(
    () => habits.filter((h) => isHabitDueOnDate(h, todayStr)),
    [habits, todayStr]
  );

  const completedHabitsToday = React.useMemo(
    () =>
      new Set(
        habitCompletions
          .filter((c) => !c.deleted_at && c.date === todayStr)
          .map((c) => c.habit_id)
      ),
    [habitCompletions, todayStr]
  );

  const suggestions = React.useMemo(
    () =>
      getSuggestedGoalTasks({
        tasks,
        goals,
        milestones,
        todayStr,
        dailyCapacity,
        maxSuggestions: 2,
      }),
    [tasks, goals, milestones, todayStr, dailyCapacity]
  );

  const greeting = getGreeting();
  const displayName = profile?.full_name?.trim();

  return (
    <div className="space-y-6">
      {/* Greeting + Date */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting}
            {displayName ? `, ${displayName}` : ""}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {formatDisplayDate(todayStr)}
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Today&apos;s Task
        </Button>
      </div>

      {/* Today's Progress */}
      <Card>
        <CardContent className="space-y-2.5 p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Today&apos;s Progress</span>
            <span className="text-muted-foreground">
              {progress.completed} of {progress.total} done ({progress.percentage}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Today's task completion"
            className="h-2.5 w-full overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Overdue Compact Tappable Banner */}
      {overdueTasks.length > 0 && (
        <Link
          href="/tasks?view=overdue"
          className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-surface px-4 py-3 text-sm transition-colors hover:bg-subtle"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
            <span className="font-medium text-foreground">
              {overdueTasks.length} overdue{" "}
              {overdueTasks.length === 1 ? "task" : "tasks"} waiting for review
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            Review
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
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
          {/* Today's Tasks */}
          <section aria-labelledby="today-tasks-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="today-tasks-heading"
                className="text-base font-semibold tracking-tight"
              >
                Today&apos;s Tasks
              </h2>
              <Link
                href="/tasks"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all tasks
              </Link>
            </div>

            {todayTasks.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-sm font-medium">
                    Nothing scheduled for today yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add a task for today or accept a suggestion from your active
                    goals below.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {todayTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    category={
                      task.category_id
                        ? categoryById.get(task.category_id)
                        : undefined
                    }
                    rescheduleCount={rescheduleCounts.get(task.id) ?? 0}
                    onToggleComplete={(t) => void toggleTaskComplete(t)}
                    onEdit={(t) => {
                      setEditingTask(t);
                      setFormOpen(true);
                    }}
                    onReschedule={(t) => setReschedulingTask(t)}
                    onArchive={(id) => void archiveTask(id)}
                    onDelete={(id) => void deleteTask(id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Suggested from Goals Smart Card */}
          {suggestions.length > 0 && (
            <Card className="border-primary/25 bg-surface/60">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <CardTitle>Suggested from Goals</CardTitle>
                </div>
                <CardDescription>
                  You have room in today&apos;s capacity ({todayTasks.length}/
                  {dailyCapacity}). Schedule one with a single tap.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {suggestions.map(({ task, goal, reason }) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <BidiText
                        as="p"
                        text={task.title}
                        className="text-sm font-medium"
                      />
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <BidiText text={goal.title} /> · {reason}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => void rescheduleTask(task, todayStr, null)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Today
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Today's Habits */}
          <section aria-labelledby="today-habits-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="today-habits-heading"
                className="text-base font-semibold tracking-tight"
              >
                Today&apos;s Habits
              </h2>
              <Link
                href="/habits"
                className="text-xs font-medium text-primary hover:underline"
              >
                Manage habits
              </Link>
            </div>

            {dueTodayHabits.length === 0 ? (
              <Card>
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <span className="text-xs text-muted-foreground">
                    No habits due today.
                  </span>
                  <Link
                    href="/habits"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Add habit
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dueTodayHabits.map((habit) => {
                  const done = completedHabitsToday.has(habit.id);
                  const flexProgress = getFlexibleHabitProgress(
                    habit,
                    habitCompletions,
                    todayStr
                  );
                  const streak = getHabitStreak(
                    habit,
                    habitCompletions,
                    todayStr
                  );
                  return (
                    <Card key={habit.id}>
                      <CardContent className="flex items-center justify-between gap-2 p-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              void toggleHabitCompletion(habit.id, todayStr)
                            }
                            aria-label={
                              done
                                ? `Undo habit "${habit.title}"`
                                : `Complete habit "${habit.title}"`
                            }
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                              done
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-transparent hover:border-primary"
                            )}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <BidiText
                            text={habit.title}
                            className={cn(
                              "truncate text-sm font-medium",
                              done && "text-muted-foreground line-through"
                            )}
                          />
                        </div>
                        {flexProgress ? (
                          <Badge
                            variant={flexProgress.met ? "success" : "outline"}
                            className="shrink-0 text-[11px]"
                          >
                            {flexProgress.completedInPeriod}/
                            {flexProgress.targetCount} {flexProgress.period}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="shrink-0 gap-1 text-[11px]">
                            <Flame className="h-3 w-3 text-primary" />
                            {streak}d
                          </Badge>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Upcoming (Collapsed by default) */}
          <Card>
            <button
              type="button"
              onClick={() => setUpcomingExpanded((prev) => !prev)}
              aria-expanded={upcomingExpanded}
              className="flex min-h-[52px] w-full items-center justify-between px-5 py-3 text-left"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">Upcoming</span>
                <Badge variant="outline">{upcomingTasks.length}</Badge>
              </div>
              {upcomingExpanded ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {upcomingExpanded && (
              <CardContent className="space-y-2.5 border-t border-border pt-3">
                {upcomingTasks.length === 0 ? (
                  <p className="py-2 text-xs text-muted-foreground">
                    No upcoming scheduled tasks.
                  </p>
                ) : (
                  upcomingTasks.slice(0, 5).map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      category={
                        task.category_id
                          ? categoryById.get(task.category_id)
                          : undefined
                      }
                      rescheduleCount={rescheduleCounts.get(task.id) ?? 0}
                      onToggleComplete={(t) => void toggleTaskComplete(t)}
                      onEdit={(t) => {
                        setEditingTask(t);
                        setFormOpen(true);
                      }}
                      onReschedule={(t) => setReschedulingTask(t)}
                      onArchive={(id) => void archiveTask(id)}
                      onDelete={(id) => void deleteTask(id)}
                    />
                  ))
                )}
              </CardContent>
            )}
          </Card>

          {/* Up to 3 Active Goals */}
          <section aria-labelledby="active-goals-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="active-goals-heading"
                className="text-base font-semibold tracking-tight"
              >
                Active Goals
              </h2>
              <Link
                href="/goals"
                className="text-xs font-medium text-primary hover:underline"
              >
                Manage goals
              </Link>
            </div>

            {activeGoals.length === 0 ? (
              <Card>
                <CardContent className="flex items-center justify-between gap-3 py-5">
                  <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <Target className="h-4 w-4 text-primary" />
                    <span>No active goals yet. Create one in Goals.</span>
                  </div>
                  <Link
                    href="/goals"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Create goal
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {activeGoals.map((goal) => {
                  const gProgress = calculateGoalProgress(
                    goal.id,
                    milestones,
                    tasks
                  );
                  return (
                    <Link key={goal.id} href={`/goals/${goal.id}`}>
                      <Card className="h-full transition-colors hover:bg-subtle">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">
                            <BidiText text={goal.title} />
                          </CardTitle>
                          {goal.target_date && (
                            <CardDescription className="text-xs">
                              Target: {formatDisplayDate(goal.target_date)}
                            </CardDescription>
                          )}
                        </CardHeader>
                        <CardContent className="space-y-1.5 pt-0">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                              {gProgress.completedMilestones}/
                              {gProgress.totalMilestones} milestones
                            </span>
                            <span className="font-medium text-foreground">
                              {gProgress.percentage}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${gProgress.percentage}%` }}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <TaskFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        defaultDate={todayStr}
      />

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
