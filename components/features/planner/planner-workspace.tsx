"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTheme } from "next-themes";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { formatDisplayDate } from "@/lib/domain/dates";
import {
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
} from "@/lib/domain/planner";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import type { Task } from "@/types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const COMPLETED_INITIAL_COUNT = 5;

function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

export function PlannerWorkspace() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const {
    tasks,
    cardColors,
    todayStr,
    toggleTaskComplete,
    deleteTask,
  } = useClarity();

  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const [showAllCompleted, setShowAllCompleted] = React.useState(false);
  const weekSwipeStartX = React.useRef<number | null>(null);

  // Task bottom sheet
  const [taskSheetOpen, setTaskSheetOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);

  React.useEffect(() => {
    setSelectedDate(todayStr);
  }, [todayStr]);

  const tasksByDate = React.useMemo(() => groupTasksByDate(tasks), [tasks]);

  const completedTasks = React.useMemo(
    () =>
      tasks
        .filter(
          (t) => !t.deleted_at && !t.archived_at && t.status === "completed"
        )
        .sort((a, b) =>
          (b.completed_at ?? b.updated_at).localeCompare(
            a.completed_at ?? a.updated_at
          )
        ),
    [tasks]
  );

  const visibleCompletedTasks = showAllCompleted
    ? completedTasks
    : completedTasks.slice(0, COMPLETED_INITIAL_COUNT);

  const weekDates = React.useMemo(
    () => getWeekDates(selectedDate),
    [selectedDate]
  );

  const weekStart = weekDates[0] ?? selectedDate;
  const weekEnd = weekDates[6] ?? selectedDate;
  const isCurrentWeek = weekStart <= todayStr && todayStr <= weekEnd;

  const weekLabel = isCurrentWeek
    ? "This week"
    : `${format(parseDate(weekStart), "MMM d")} – ${format(
        parseDate(weekEnd),
        weekStart.slice(0, 7) === weekEnd.slice(0, 7) ? "d" : "MMM d"
      )}`;

  const selectedDateObj = parseDate(selectedDate);
  const selectedDayTitle = format(selectedDateObj, "EEE, MMM d");
  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];

  function handleWeekTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    weekSwipeStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleWeekTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (weekSwipeStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? weekSwipeStartX.current;
    const delta = endX - weekSwipeStartX.current;
    weekSwipeStartX.current = null;

    if (delta < -45) {
      setSelectedDate((prev) => navigatePlannerDate(prev, "week", "next"));
    } else if (delta > 45) {
      setSelectedDate((prev) => navigatePlannerDate(prev, "week", "prev"));
    }
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <FocusHeader title="Planner" subtitle="Plan your tasks" />

      <div className="space-y-5 px-4 pt-5 pb-8 md:px-0">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* This Week + Selected Day */}
          <section className="focus-card p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[15px] font-semibold">{weekLabel}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous week"
                  onClick={() =>
                    setSelectedDate((prev) =>
                      navigatePlannerDate(prev, "week", "prev")
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-subtle"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayStr)}
                  className="h-9 rounded-xl border border-border bg-card px-3 text-[13px] font-semibold text-foreground hover:bg-subtle"
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label="Next week"
                  onClick={() =>
                    setSelectedDate((prev) =>
                      navigatePlannerDate(prev, "week", "next")
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-subtle"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Swipeable 7-Day Strip */}
            <div
              onTouchStart={handleWeekTouchStart}
              onTouchEnd={handleWeekTouchEnd}
              className="grid touch-pan-y grid-cols-7 gap-1.5"
            >
              {weekDates.map((dStr) => {
                const dt = parseDate(dStr);
                const dayTasks = tasksByDate.get(dStr) ?? [];
                const isToday = dStr === todayStr;
                const isSel = dStr === selectedDate;

                return (
                  <button
                    key={dStr}
                    type="button"
                    onClick={() => setSelectedDate(dStr)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border py-2 transition-colors",
                      isSel
                        ? "border-primary bg-surface ring-1 ring-primary"
                        : "border-border bg-subtle hover:bg-card"
                    )}
                  >
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {DAY_NAMES[dt.getDay()]}
                    </span>
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-[15px] font-semibold",
                        isToday ? "bg-accent text-white" : "text-foreground"
                      )}
                    >
                      {dt.getDate()}
                    </span>
                    <span className="flex h-1.5 items-center gap-1">
                      {dayTasks.slice(0, 3).map((t) => (
                        <i
                          key={t.id}
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            t.status === "completed"
                              ? "bg-[#2E9E6B]"
                              : "bg-warning"
                          )}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Day Header */}
            <div className="mt-5 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold">{selectedDayTitle}</h3>
                <p className="text-xs text-muted-foreground">
                  {selectedDayTasks.length === 0
                    ? "Nothing scheduled"
                    : `${selectedDayTasks.length} ${
                        selectedDayTasks.length === 1 ? "task" : "tasks"
                      } scheduled`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setTaskSheetOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-accent px-3.5 text-sm font-semibold text-white transition-transform active:scale-95"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            </div>

            {/* Selected Day Tasks */}
            <div className="mt-3 space-y-2.5">
              {selectedDayTasks.length === 0 ? (
                <p className="py-5 text-center text-sm text-muted-foreground">
                  Tap &quot;Add Task&quot; to plan this day
                </p>
              ) : (
                selectedDayTasks.map((task) => {
                  const done = task.status === "completed";
                  const colorSpec = getCardColorSpec(cardColors[task.id]);
                  const tint = isDark
                    ? colorSpec.tintDark
                    : colorSpec.tintLight;
                  const border = isDark
                    ? colorSpec.borderDark
                    : colorSpec.borderLight;

                  return (
                    <div
                      key={task.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setEditingTask(task);
                        setTaskSheetOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setEditingTask(task);
                          setTaskSheetOpen(true);
                        }
                      }}
                      style={{ backgroundColor: tint, borderColor: border }}
                      className="flex cursor-pointer items-center gap-3 rounded-[18px] border p-3 transition-transform active:scale-[0.985]"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleTaskComplete(task);
                        }}
                        aria-label={
                          done
                            ? `Mark "${task.title}" pending`
                            : `Complete "${task.title}"`
                        }
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] border-2 transition-colors",
                          done
                            ? "border-[#2E9E6B] bg-[#2E9E6B] text-white"
                            : "border-border bg-subtle text-transparent"
                        )}
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <BidiText
                        text={task.title}
                        className={cn(
                          "min-w-0 flex-1 truncate text-[15px] font-medium",
                          done && "text-muted-foreground line-through"
                        )}
                      />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteTask(task.id);
                        }}
                        aria-label={`Delete "${task.title}"`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Completed tasks Card */}
          <section className="focus-card p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <CheckCircle2 className="h-5 w-5 text-[#2E9E6B]" />
                <span>Completed tasks</span>
              </h3>
              <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {completedTasks.length}
              </span>
            </div>

            {completedTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No completed tasks yet
              </p>
            ) : (
              <>
                <div className="mt-3 space-y-2">
                  {visibleCompletedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-subtle px-3.5 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleTaskComplete(task)}
                        aria-label={`Restore "${task.title}" to pending`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2E9E6B] text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <BidiText
                          as="p"
                          text={task.title}
                          className="truncate text-sm font-medium text-muted-foreground line-through"
                        />
                        {task.completed_at && (
                          <p className="text-[11px] text-muted-foreground">
                            {formatDisplayDate(task.completed_at.slice(0, 10))}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {completedTasks.length > COMPLETED_INITIAL_COUNT && (
                  <button
                    type="button"
                    onClick={() => setShowAllCompleted((prev) => !prev)}
                    className="mt-3 flex min-h-[40px] w-full items-center justify-center rounded-xl bg-surface text-xs font-semibold text-primary hover:opacity-90"
                  >
                    {showAllCompleted
                      ? "Show less"
                      : `View more (${
                          completedTasks.length - COMPLETED_INITIAL_COUNT
                        })`}
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Add / Edit Task Sheet */}
      <FocusTaskSheet
        open={taskSheetOpen}
        onClose={() => {
          setTaskSheetOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        defaultDate={selectedDate}
      />
    </div>
  );
}
