"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTheme } from "next-themes";
import {
  ArrowRightCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import {
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
} from "@/lib/domain/planner";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InboxItem, Task } from "@/types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

export function PlannerWorkspace() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const {
    tasks,
    inboxItems,
    cardColors,
    todayStr,
    createInboxItem,
    markInboxItemConverted,
    deleteInboxItem,
    createTask,
    createGoal,
    toggleTaskComplete,
    rescheduleTask,
    deleteTask,
  } = useClarity();

  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const [ideaText, setIdeaText] = React.useState("");
  const [addingIdea, setAddingIdea] = React.useState(false);

  // Task bottom sheet
  const [taskSheetOpen, setTaskSheetOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);

  // Convert idea bottom sheet
  const [convertingIdea, setConvertingIdea] = React.useState<InboxItem | null>(
    null
  );
  const [convertKind, setConvertKind] = React.useState<"Task" | "Goal">("Task");
  const [convertDate, setConvertDate] = React.useState(todayStr);
  const [converting, setConverting] = React.useState(false);

  React.useEffect(() => {
    setSelectedDate(todayStr);
  }, [todayStr]);

  const activeIdeas = React.useMemo(
    () => inboxItems.filter((i) => !i.deleted_at && !i.archived),
    [inboxItems]
  );

  const tasksByDate = React.useMemo(() => groupTasksByDate(tasks), [tasks]);

  const undatedTasks = React.useMemo(
    () =>
      tasks.filter(
        (t) =>
          !t.deleted_at &&
          !t.archived_at &&
          t.scheduled_date === null &&
          t.status === "pending"
      ),
    [tasks]
  );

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
  const monthLabel = format(selectedDateObj, "MMMM yyyy");
  const selectedDayTitle = format(selectedDateObj, "EEE, MMM d");
  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];

  async function handleAddIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = inboxItemCreateSchema.safeParse({
      text: ideaText,
      type: "note",
    });
    if (!parsed.success) return;

    setAddingIdea(true);
    try {
      await createInboxItem(parsed.data);
      setIdeaText("");
    } finally {
      setAddingIdea(false);
    }
  }

  async function handleConvertIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!convertingIdea) return;
    setConverting(true);
    try {
      if (convertKind === "Task") {
        await createTask({
          title: convertingIdea.text,
          scheduled_date: convertDate.trim() || null,
          priority: "medium",
        });
        if (convertDate.trim()) {
          setSelectedDate(convertDate.trim());
        }
      } else {
        await createGoal({
          title: convertingIdea.text,
          priority: "medium",
          status: "active",
        });
      }
      await markInboxItemConverted(
        convertingIdea.id,
        convertKind.toLowerCase()
      );
      setConvertingIdea(null);
    } finally {
      setConverting(false);
    }
  }

  return (
    <div>
      <FocusHeader title="Focus" subtitle="Clarity over brain fog" />

      <div className="space-y-5 px-4 pt-5 pb-8 md:px-0">
        <div>
          <h2 className="text-[28px] font-bold tracking-tight">Planner</h2>
          <p className="text-sm text-muted-foreground">{monthLabel}</p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column on Desktop: This Week + Selected Day */}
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

            {/* 7-Day Strip */}
            <div className="grid grid-cols-7 gap-1.5">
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

          {/* Right Column on Desktop: Ideas + No Date Yet */}
          <div className="space-y-5 lg:col-span-5">
            {/* Ideas Card */}
            <section className="focus-card p-5">
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <Lightbulb className="h-5 w-5 text-primary" />
                <span>Ideas</span>
              </h3>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Capture an idea now; turn it into a task or goal when you are
                ready.
              </p>

              <form onSubmit={handleAddIdea} className="mt-3.5 space-y-2.5">
                <textarea
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder="Write an idea..."
                  dir="auto"
                  className="min-h-[92px] w-full resize-y rounded-2xl border border-border bg-subtle px-3.5 py-3 text-[15px] text-foreground outline-none focus:border-primary"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={addingIdea || !ideaText.trim()}
                    className="rounded-xl bg-accent px-5 text-white"
                  >
                    {addingIdea ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Add
                  </Button>
                </div>
              </form>

              <div className="mt-4 space-y-2.5">
                {activeIdeas.length === 0 ? (
                  <p className="py-2 text-center text-sm text-muted-foreground">
                    No ideas yet
                  </p>
                ) : (
                  activeIdeas.map((idea) => (
                    <div
                      key={idea.id}
                      className="flex items-center gap-2.5 rounded-2xl border border-border bg-subtle p-3"
                    >
                      <BidiText
                        text={idea.text}
                        className="min-w-0 flex-1 text-[15px] break-words"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setConvertingIdea(idea);
                          setConvertKind("Task");
                          setConvertDate(selectedDate);
                        }}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-surface px-3 text-[13px] font-semibold text-primary"
                      >
                        <ArrowRightCircle className="h-4 w-4" />
                        Convert
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteInboxItem(idea.id)}
                        aria-label="Delete idea"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:text-danger"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* No Date Yet Card */}
            <section className="focus-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Calendar className="h-5 w-5 text-primary" />
                  <span>No date yet</span>
                </h3>
                <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {undatedTasks.length}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Tap &quot;Set date&quot; to give a task a day in one step.
              </p>

              <div className="mt-3 space-y-2.5">
                {undatedTasks.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    All tasks have a date
                  </p>
                ) : (
                  undatedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 rounded-[18px] border border-border bg-card p-3"
                    >
                      <BidiText
                        text={task.title}
                        className="min-w-0 flex-1 truncate text-[15px] font-medium"
                      />
                      <label className="relative inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-surface px-3 text-[13px] font-semibold text-primary">
                        <Calendar className="h-4 w-4" />
                        <span>Set date</span>
                        <input
                          type="date"
                          aria-label={`Set date for ${task.title}`}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) return;
                            void rescheduleTask(task, val, task.scheduled_time);
                            setSelectedDate(val);
                          }}
                          className="absolute inset-0 cursor-pointer opacity-0"
                        />
                      </label>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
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

      {/* Convert Idea Bottom Sheet */}
      <BottomSheetDialog
        open={Boolean(convertingIdea)}
        onClose={() => setConvertingIdea(null)}
        title="Convert idea"
        titleId="convert-idea-title"
        closeLabel="Close convert sheet"
      >
        {convertingIdea && (
          <form onSubmit={handleConvertIdea} className="space-y-4">
            <div className="rounded-xl border border-border bg-subtle p-3 text-[15px] text-muted-foreground">
              <BidiText text={convertingIdea.text} />
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-subtle p-1">
              {(["Task", "Goal"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setConvertKind(k)}
                  className={cn(
                    "min-h-[42px] rounded-xl text-sm font-semibold transition-colors",
                    convertKind === k
                      ? "bg-accent text-white"
                      : "text-muted-foreground"
                  )}
                >
                  {k}
                </button>
              ))}
            </div>

            {convertKind === "Task" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="convert-idea-date"
                  className="block text-[13px] text-muted-foreground"
                >
                  Date (optional)
                </label>
                <Input
                  id="convert-idea-date"
                  type="date"
                  dir="ltr"
                  value={convertDate}
                  onChange={(e) => setConvertDate(e.target.value)}
                  className="h-12 rounded-2xl"
                />
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConvertingIdea(null)}
                className="h-12 flex-1 rounded-2xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={converting}
                className="h-12 flex-1 rounded-2xl bg-accent text-white"
              >
                {converting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </form>
        )}
      </BottomSheetDialog>
    </div>
  );
}
