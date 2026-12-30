"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatDisplayDate } from "@/lib/domain/dates";
import {
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
} from "@/lib/domain/planner";
import { cn } from "@/lib/utils/cn";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { TaskRow, formatTime, useTaskAccent } from "@/components/features/task-row";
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
  const { tasks, todayStr, toggleTaskComplete } = useClarity();
  const accentOf = useTaskAccent();
  const [completedOpen, setCompletedOpen] = React.useState(false);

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
  const selectedDayTasks = [...(tasksByDate.get(selectedDate) ?? [])].sort(
    (a, b) =>
      (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99")
  );
  const doneCount = selectedDayTasks.filter(
    (t) => t.status === "completed"
  ).length;

  function openTask(task: Task | null) {
    setEditingTask(task);
    setTaskSheetOpen(true);
  }
  useAddAction(() => openTask(null));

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
    <div className="w-full min-w-0">
      <FocusHeader
        title="Planner"
        eyebrow={format(selectedDateObj, "MMMM yyyy")}
      />

      <div className="grid grid-cols-1 gap-6 px-5 pt-5 pb-4 md:px-0 lg:grid-cols-12 lg:items-start">
        <section className="min-w-0 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-muted-foreground">
              {weekLabel}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() =>
                  setSelectedDate((prev) =>
                    navigatePlannerDate(prev, "week", "prev")
                  )
                }
                className="focus-card flex h-9 w-9 items-center justify-center"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayStr)}
                className="focus-card h-9 px-4 text-[13px] font-semibold"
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
                className="focus-card flex h-9 w-9 items-center justify-center"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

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
                  aria-pressed={isSel}
                  onClick={() => setSelectedDate(dStr)}
                  className={cn(
                    "flex h-[74px] flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-semibold",
                    isSel
                      ? "bg-accent text-white shadow-[0_10px_20px_rgba(23,37,84,0.25)]"
                      : "bg-card text-muted-foreground"
                  )}
                >
                  <span>{DAY_NAMES[dt.getDay()]}</span>
                  <span
                    className={cn(
                      "text-[17px] font-bold",
                      !isSel && (isToday ? "text-primary" : "text-foreground")
                    )}
                  >
                    {dt.getDate()}
                  </span>
                  <span className="flex h-1.5 items-center gap-0.5">
                    {dayTasks.slice(0, 3).map((t) => (
                      <i
                        key={t.id}
                        className="h-[5px] w-[5px] rounded-full bg-[#8FA9F5]"
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold">{selectedDayTitle}</h2>
            <span className="text-[12.5px] font-semibold text-muted-foreground">
              {selectedDayTasks.length === 0
                ? "Nothing scheduled"
                : `${doneCount} of ${selectedDayTasks.length} done`}
            </span>
          </div>

          {selectedDayTasks.length === 0 ? (
            <button
              type="button"
              onClick={() => openTask(null)}
              className="focus-card w-full py-7 text-sm text-muted-foreground"
            >
              Tap + to plan this day
            </button>
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-2.5">
                  <span className="w-14 shrink-0 text-[11.5px] font-semibold text-muted-foreground">
                    {task.scheduled_time
                      ? formatTime(task.scheduled_time)
                      : "Anytime"}
                  </span>
                  <TaskRow task={task} onOpen={openTask} edge />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="focus-card p-4 lg:col-span-5">
          <button
            type="button"
            aria-expanded={completedOpen}
            onClick={() => setCompletedOpen((prev) => !prev)}
            className="flex w-full items-center gap-3 text-left"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-success/10 text-success">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">Completed</span>
              <span className="block text-[12.5px] text-muted-foreground">
                {completedTasks.length}{" "}
                {completedTasks.length === 1 ? "task" : "tasks"}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "h-5 w-5 text-muted-foreground transition-transform",
                completedOpen && "rotate-180"
              )}
            />
          </button>

          {completedOpen && completedTasks.length > 0 && (
            <>
              <div className="mt-3 space-y-2">
                {visibleCompletedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 rounded-2xl bg-subtle px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleTaskComplete(task)}
                      aria-label={`Restore "${task.title}" to pending`}
                      style={{ backgroundColor: accentOf(task) }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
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
                  className="mt-3 min-h-[40px] w-full rounded-xl bg-surface text-xs font-semibold text-primary"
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
