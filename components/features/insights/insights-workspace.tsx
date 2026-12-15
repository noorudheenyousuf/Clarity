"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  History,
  Target,
} from "lucide-react";
import { addDaysToDateString, formatDisplayDate } from "@/lib/domain/dates";
import {
  getCompletionSeries,
  getHabitConsistencySummary,
  getRescheduleTrendSeries,
  getWeeklyReviewSummary,
  type InsightsRange,
} from "@/lib/domain/insights";
import { filterTasksByView } from "@/lib/domain/tasks";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Task } from "@/types";

export function InsightsWorkspace() {
  const {
    loading,
    error,
    tasks,
    goals,
    milestones,
    reschedules,
    habits,
    habitCompletions,
    todayStr,
    rescheduleTask,
  } = useClarity();

  const [tab, setTab] = React.useState<"insights" | "review">("insights");
  const [range, setRange] = React.useState<InsightsRange>("daily");
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  const completedTasks = React.useMemo(
    () => filterTasksByView(tasks, "completed", todayStr),
    [tasks, todayStr]
  );

  const overdueTasks = React.useMemo(
    () => filterTasksByView(tasks, "overdue", todayStr),
    [tasks, todayStr]
  );

  const completionSeries = React.useMemo(
    () => getCompletionSeries(tasks, todayStr, range),
    [tasks, todayStr, range]
  );

  const rescheduleSeries = React.useMemo(
    () => getRescheduleTrendSeries(reschedules, todayStr),
    [reschedules, todayStr]
  );

  const habitSummary = React.useMemo(
    () => getHabitConsistencySummary(habits, habitCompletions, todayStr),
    [habits, habitCompletions, todayStr]
  );

  const weeklyReview = React.useMemo(
    () => getWeeklyReviewSummary(tasks, goals, milestones, todayStr),
    [tasks, goals, milestones, todayStr]
  );

  const tomorrowStr = addDaysToDateString(todayStr, 1);

  if (loading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Loading insights...
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-danger">
          {error}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="text-sm text-muted-foreground">
            Track real progress, habit consistency, and your weekly review.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Insights sections"
          className="inline-flex rounded-xl border border-border bg-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "insights"}
            onClick={() => setTab("insights")}
            className={cn(
              "min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors",
              tab === "insights"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Insights
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "review"}
            onClick={() => setTab("review")}
            className={cn(
              "min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors",
              tab === "review"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Weekly Review
          </button>
        </div>
      </div>

      {tab === "insights" ? (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <span>Completed</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold">
                  {completedTasks.length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  <span>Overdue</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold">
                  {overdueTasks.length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <History className="h-4 w-4 text-accent" />
                  <span>Reschedules</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold">
                  {reschedules.filter((r) => !r.deleted_at).length}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Flame className="h-4 w-4 text-primary" />
                  <span>Habits (7d)</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold">
                  {habitSummary.percentage}%
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Completion Chart */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>Task Completions</CardTitle>
              <div className="inline-flex rounded-xl border border-border bg-subtle p-1">
                {(["daily", "weekly", "monthly"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={cn(
                      "min-h-[34px] rounded-lg px-2.5 text-xs font-medium capitalize",
                      range === r
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Completed"
                    fill="#174F85"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Reschedule Trends */}
          <Card>
            <CardHeader>
              <CardTitle>Reschedule Trend (Last 14 Days)</CardTitle>
            </CardHeader>
            <CardContent className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rescheduleSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Reschedules"
                    stroke="#2878C8"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Goal Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Active Goal Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {weeklyReview.goalsWithProgress.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active goals yet.
                </p>
              ) : (
                weeklyReview.goalsWithProgress.map(({ goal, progress }) => (
                  <div key={goal.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <BidiText text={goal.title} className="font-medium" />
                      <span className="text-xs text-muted-foreground">
                        {progress.percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Completed History */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Completed History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {completedTasks.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No completed tasks yet.
                </p>
              ) : (
                completedTasks.slice(0, 10).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle px-3 py-2 text-sm"
                  >
                    <BidiText text={t.title} className="truncate font-medium" />
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t.completed_at
                        ? formatDisplayDate(t.completed_at.slice(0, 10))
                        : ""}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Weekly Review: Completed This Week */}
          <Card>
            <CardHeader>
              <CardTitle>
                Completed This Week ({weeklyReview.completedThisWeek.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {weeklyReview.completedThisWeek.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No tasks completed in the last 7 days.
                </p>
              ) : (
                weeklyReview.completedThisWeek.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle px-3 py-2 text-sm"
                  >
                    <BidiText text={t.title} className="font-medium" />
                    <Badge variant="success" className="text-[11px]">
                      {t.completed_at
                        ? formatDisplayDate(t.completed_at.slice(0, 10))
                        : "Done"}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Weekly Review: Unfinished with One-Tap Reschedule */}
          <Card>
            <CardHeader>
              <CardTitle>
                Unfinished &amp; Overdue ({weeklyReview.unfinishedTasks.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {weeklyReview.unfinishedTasks.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Everything scheduled up to today is clear!
                </p>
              ) : (
                weeklyReview.unfinishedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-subtle p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <BidiText
                        as="p"
                        text={task.title}
                        className="text-sm font-medium"
                      />
                      {task.scheduled_date && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Scheduled: {formatDisplayDate(task.scheduled_date)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void rescheduleTask(task, todayStr)}
                      >
                        Today
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void rescheduleTask(task, tomorrowStr)}
                      >
                        Tomorrow
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setReschedulingTask(task)}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Pick date
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Weekly Review: Goals That Progressed */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <span>Goals Progress</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {weeklyReview.goalsWithProgress.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active goals to review.
                </p>
              ) : (
                weeklyReview.goalsWithProgress.map(({ goal, progress }) => (
                  <div key={goal.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <BidiText text={goal.title} className="font-medium" />
                      <span className="text-xs text-muted-foreground">
                        {progress.completedMilestones}/{progress.totalMilestones}{" "}
                        milestones · {progress.percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Weekly Review: Next Week Priorities */}
          <Card>
            <CardHeader>
              <CardTitle>
                Next 7 Days Priorities ({weeklyReview.nextWeekPriorities.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {weeklyReview.nextWeekPriorities.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nothing scheduled for the next 7 days yet.
                </p>
              ) : (
                weeklyReview.nextWeekPriorities.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-subtle px-3 py-2 text-sm"
                  >
                    <BidiText text={t.title} className="font-medium" />
                    <Badge variant="outline" className="text-[11px]">
                      {t.scheduled_date
                        ? formatDisplayDate(t.scheduled_date)
                        : ""}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
