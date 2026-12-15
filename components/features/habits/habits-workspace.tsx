"use client";

import * as React from "react";
import { Archive, Check, Flame, Plus, Repeat, Trash2 } from "lucide-react";
import {
  getFlexibleHabitProgress,
  getHabitStreak,
  getRecentHabitHistory,
  isHabitDueOnDate,
} from "@/lib/domain/habits";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { HabitFormDialog } from "@/components/features/habits/habit-form-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function HabitsWorkspace() {
  const {
    loading,
    error,
    habits,
    habitCompletions,
    todayStr,
    toggleHabitCompletion,
    toggleArchiveHabit,
    deleteHabit,
  } = useClarity();

  const [formOpen, setFormOpen] = React.useState(false);

  const activeHabits = React.useMemo(
    () => habits.filter((h) => !h.deleted_at && !h.archived),
    [habits]
  );

  const completedTodaySet = React.useMemo(
    () =>
      new Set(
        habitCompletions
          .filter((c) => !c.deleted_at && c.date === todayStr)
          .map((c) => c.habit_id)
      ),
    [habitCompletions, todayStr]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Habits</h1>
          <p className="text-sm text-muted-foreground">
            Track daily and recurring routines separately from one-off tasks.
          </p>
        </div>

        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          New Habit
        </Button>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading habits...
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-danger">
            {error}
          </CardContent>
        </Card>
      ) : activeHabits.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <Repeat className="mx-auto mb-2 h-6 w-6 text-primary" />
            <p className="text-sm font-medium">No habits yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add a daily or weekly habit to track streaks and consistency.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {activeHabits.map((habit) => {
            const dueToday = isHabitDueOnDate(habit, todayStr);
            const doneToday = completedTodaySet.has(habit.id);
            const flexProgress = getFlexibleHabitProgress(
              habit,
              habitCompletions,
              todayStr
            );
            const streak = getHabitStreak(habit, habitCompletions, todayStr);
            const history = getRecentHabitHistory(
              habit,
              habitCompletions,
              todayStr,
              7
            );

            return (
              <Card key={habit.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        disabled={!dueToday}
                        onClick={() =>
                          void toggleHabitCompletion(habit.id, todayStr)
                        }
                        aria-label={
                          doneToday
                            ? `Undo "${habit.title}" for today`
                            : `Complete "${habit.title}" for today`
                        }
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                          !dueToday && "cursor-not-allowed opacity-40",
                          doneToday
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-transparent hover:border-primary"
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <div className="min-w-0">
                        <BidiText
                          as="p"
                          text={habit.title}
                          className="text-sm font-medium"
                        />
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="text-[11px] capitalize">
                            {habit.recurrence === "flexible" && flexProgress
                              ? `${flexProgress.targetCount}× / ${flexProgress.period}`
                              : habit.recurrence}
                          </Badge>
                          {flexProgress ? (
                            <Badge
                              variant={flexProgress.met ? "success" : "default"}
                              className="text-[11px]"
                            >
                              {flexProgress.completedInPeriod}/
                              {flexProgress.targetCount} this{" "}
                              {flexProgress.period}
                            </Badge>
                          ) : (
                            <Badge variant="default" className="gap-1 text-[11px]">
                              <Flame className="h-3 w-3" />
                              {streak} day{streak === 1 ? "" : "s"}
                            </Badge>
                          )}
                          {!dueToday && (
                            <span className="text-[11px] text-muted-foreground">
                              Not due today
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void toggleArchiveHabit(habit.id, true)}
                        aria-label={`Archive "${habit.title}"`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteHabit(habit.id)}
                        aria-label={`Delete "${habit.title}"`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Last 7 days mini completion history */}
                  <div className="flex items-center gap-1.5 pl-14">
                    <span className="mr-1 text-[11px] text-muted-foreground">
                      Last 7d:
                    </span>
                    {history.map((day) => (
                      <span
                        key={day.date}
                        title={`${day.date}: ${day.completed ? "Done" : day.due ? "Missed/Pending" : "Rest"}`}
                        className={cn(
                          "h-3 w-3 rounded-full border",
                          day.completed
                            ? "border-primary bg-primary"
                            : day.due
                              ? "border-border bg-subtle"
                              : "border-transparent bg-border/40"
                        )}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <HabitFormDialog open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  );
}
