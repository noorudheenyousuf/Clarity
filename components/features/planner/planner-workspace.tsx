"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { completedDay, completedItems } from "@/lib/domain/completed";
import {
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
} from "@/lib/domain/planner";
import { cn } from "@/lib/utils/cn";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { CompletedSection } from "@/components/features/completed-section";
import { MonthPickerSheet } from "@/components/features/planner/month-picker-sheet";
import { FocusHeader } from "@/components/features/focus-header";
import { TaskRow } from "@/components/features/task-row";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import type { Task } from "@/types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

export function PlannerWorkspace() {
  const { tasks, milestones, goals, todayStr, profile } = useClarity();
  const [calendarOpen, setCalendarOpen] = React.useState(false);

  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const weekSwipeStartX = React.useRef<number | null>(null);

  // Task bottom sheet
  const [taskSheetOpen, setTaskSheetOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);

  React.useEffect(() => {
    setSelectedDate(todayStr);
  }, [todayStr]);

  const tasksByDate = React.useMemo(() => groupTasksByDate(tasks), [tasks]);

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
  const selectedDayTasks = (tasksByDate.get(selectedDate) ?? [])
    .filter((t) => t.status === "pending")
    .sort((a, b) =>
      (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99")
    );
  const doneThatDay = completedItems(tasks, milestones, goals).filter(
    (t) => completedDay(t, profile?.timezone) === selectedDate
  );
  const dayTotal = selectedDayTasks.length + doneThatDay.length;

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

      <div className="px-5 pt-5 pb-4 md:px-0">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              aria-haspopup="dialog"
              aria-label={`${weekLabel}. Open calendar`}
              className="flex min-h-[40px] items-center gap-1.5 text-[13px] font-semibold text-muted-foreground"
            >
              <CalendarDays className="h-4 w-4 text-primary" />
              {weekLabel}
            </button>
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
              {dayTotal === 0
                ? "Nothing scheduled"
                : `${doneThatDay.length} of ${dayTotal} done`}
            </span>
          </div>

          {dayTotal === 0 ? (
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
                <TaskRow key={task.id} task={task} onOpen={openTask} edge />
              ))}
            </div>
          )}
          <CompletedSection tasks={doneThatDay} onOpen={openTask} edge />
        </section>
      </div>

      <MonthPickerSheet
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        selectedDate={selectedDate}
        todayStr={todayStr}
        markedDates={new Set(tasksByDate.keys())}
        onSelect={setSelectedDate}
      />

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
