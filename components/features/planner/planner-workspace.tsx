"use client";

import * as React from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  RefreshCw,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import { formatDisplayDate } from "@/lib/domain/dates";
import {
  getMonthGridDates,
  getPlannerHeaderLabel,
  getTaskVisualStatus,
  getWeekDates,
  groupTasksByDate,
  navigatePlannerDate,
  type PlannerView,
} from "@/lib/domain/planner";
import type { GoogleCalendarEvent } from "@/lib/integrations/google-calendar";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { IdeaCapturePanel } from "@/components/features/planner/idea-capture-panel";
import { TaskCard } from "@/components/features/tasks/task-card";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Task } from "@/types";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const STATUS_PILL_STYLES = {
  completed: "bg-success/15 text-success line-through",
  overdue: "bg-warning/15 text-warning",
  pending: "bg-surface text-primary",
} as const;

export function PlannerWorkspace() {
  const {
    profile,
    categories,
    tasks,
    reschedules,
    todayStr,
    toggleTaskComplete,
    rescheduleTask,
    archiveTask,
    deleteTask,
  } = useClarity();

  const [view, setView] = React.useState<PlannerView>("month");
  const [anchorDate, setAnchorDate] = React.useState(todayStr);
  const [selectedDate, setSelectedDate] = React.useState(todayStr);
  const [draggedTaskId, setDraggedTaskId] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  // Google Calendar state
  const [gcalConnected, setGcalConnected] = React.useState(false);
  const [gcalEvents, setGcalEvents] = React.useState<GoogleCalendarEvent[]>([]);
  const [gcalLoading, setGcalLoading] = React.useState(false);
  const [gcalError, setGcalError] = React.useState<string | null>(null);
  const [syncingTaskId, setSyncingTaskId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setAnchorDate(todayStr);
    setSelectedDate(todayStr);
  }, [todayStr]);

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

  const tasksByDate = React.useMemo(() => groupTasksByDate(tasks), [tasks]);

  const gridDates = React.useMemo(() => {
    if (view === "month") return getMonthGridDates(anchorDate);
    if (view === "week") return getWeekDates(anchorDate);
    return [selectedDate];
  }, [view, anchorDate, selectedDate]);

  const loadCalendarEvents = React.useCallback(async () => {
    if (gridDates.length === 0) return;
    const first = gridDates[0]!;
    const last = gridDates[gridDates.length - 1]!;
    setGcalLoading(true);
    setGcalError(null);
    try {
      const res = await fetch(
        `/api/google-calendar/events?timeMin=${encodeURIComponent(
          `${first}T00:00:00Z`
        )}&timeMax=${encodeURIComponent(`${last}T23:59:59Z`)}`
      );
      const data = (await res.json()) as {
        connected?: boolean;
        events?: GoogleCalendarEvent[];
        error?: string;
      };
      setGcalConnected(Boolean(data.connected));
      setGcalEvents(data.events ?? []);
      if (data.error) setGcalError(data.error);
    } catch {
      setGcalError("Unable to reach Google Calendar endpoint.");
    } finally {
      setGcalLoading(false);
    }
  }, [gridDates]);

  React.useEffect(() => {
    void loadCalendarEvents();
  }, [loadCalendarEvents]);

  async function handleConnectGoogleCalendar() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setGcalError(
        "Connect Supabase in .env.local first to enable Google Calendar OAuth."
      );
      return;
    }

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        scopes: "https://www.googleapis.com/auth/calendar.events",
        queryParams: { access_type: "offline", prompt: "consent" },
        redirectTo: `${window.location.origin}/auth/callback?next=/planner`,
      },
    });
  }

  async function handlePushTaskToCalendar(task: Task) {
    if (!task.scheduled_date || !task.scheduled_time) return;
    setSyncingTaskId(task.id);
    setGcalError(null);
    try {
      const res = await fetch("/api/google-calendar/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          scheduled_date: task.scheduled_date,
          scheduled_time: task.scheduled_time,
          duration_minutes: task.duration_minutes,
          timezone: profile?.timezone ?? "UTC",
          google_event_id: task.google_event_id,
        }),
      });
      const data = (await res.json()) as {
        google_event_id?: string;
        error?: string;
      };
      if (!res.ok) {
        setGcalError(data.error ?? "Failed to sync to Google Calendar.");
      } else {
        await loadCalendarEvents();
      }
    } finally {
      setSyncingTaskId(null);
    }
  }

  async function handleDropOnDate(targetDate: string) {
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.scheduled_date === targetDate) return;
    await rescheduleTask(task, targetDate, task.scheduled_time);
    setSelectedDate(targetDate);
  }

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, GoogleCalendarEvent[]>();
    for (const ev of gcalEvents) {
      const dateKey = ev.start.slice(0, 10);
      if (!dateKey) continue;
      const list = map.get(dateKey) ?? [];
      list.push(ev);
      map.set(dateKey, list);
    }
    return map;
  }, [gcalEvents]);

  const selectedDateTasks = tasksByDate.get(selectedDate) ?? [];
  const selectedDateEvents = eventsByDate.get(selectedDate) ?? [];
  const currentMonthPrefix = anchorDate.slice(0, 7);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Planner</h1>
          <p className="text-sm text-muted-foreground">
            {getPlannerHeaderLabel(
              view === "day" ? selectedDate : anchorDate,
              view
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Planner view"
            className="inline-flex rounded-xl border border-border bg-subtle p-1"
          >
            {(["month", "week", "day"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn(
                  "min-h-[38px] rounded-lg px-3 text-xs font-medium capitalize transition-colors",
                  view === v
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous"
              onClick={() => {
                const next = navigatePlannerDate(
                  view === "day" ? selectedDate : anchorDate,
                  view,
                  "prev"
                );
                setAnchorDate(next);
                if (view === "day") setSelectedDate(next);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAnchorDate(todayStr);
                setSelectedDate(todayStr);
              }}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next"
              onClick={() => {
                const next = navigatePlannerDate(
                  view === "day" ? selectedDate : anchorDate,
                  view,
                  "next"
                );
                setAnchorDate(next);
                if (view === "day") setSelectedDate(next);
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <IdeaCapturePanel />

      {/* Google Calendar Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-subtle px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-primary" />
          {gcalConnected ? (
            <span className="font-medium text-foreground">
              Google Calendar connected ({gcalEvents.length} events in range)
            </span>
          ) : (
            <span className="text-muted-foreground">
              Connect Google Calendar to view busy slots and push timed tasks.
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {gcalConnected ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadCalendarEvents()}
              disabled={gcalLoading}
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", gcalLoading && "animate-spin")}
              />
              Refresh
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleConnectGoogleCalendar()}
            >
              Connect Google Calendar
            </Button>
          )}
        </div>
      </div>

      {gcalError && (
        <p className="rounded-xl border border-warning/30 bg-surface px-3.5 py-2 text-xs text-warning">
          {gcalError}
        </p>
      )}

      {/* Month / Week Grid */}
      {view !== "day" && (
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
              {WEEKDAY_LABELS.map((label) => (
                <div key={label} className="py-1">
                  {label}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {gridDates.map((dateStr) => {
                const dayTasks = tasksByDate.get(dateStr) ?? [];
                const dayEvents = eventsByDate.get(dateStr) ?? [];
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const isOutsideMonth =
                  view === "month" && !dateStr.startsWith(currentMonthPrefix);
                const dayNum = Number(dateStr.slice(8, 10));

                return (
                  <div
                    key={dateStr}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedDate(dateStr)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedDate(dateStr);
                      }
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => void handleDropOnDate(dateStr)}
                    className={cn(
                      "min-h-[82px] cursor-pointer rounded-xl border p-1.5 text-left transition-colors sm:min-h-[96px]",
                      isSelected
                        ? "border-primary bg-surface/60"
                        : "border-border bg-card hover:bg-subtle",
                      isOutsideMonth && "opacity-50"
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                          isToday
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground"
                        )}
                      >
                        {dayNum}
                      </span>
                      {dayTasks.length > 0 && (
                        <span className="text-[10px] text-muted-foreground">
                          {dayTasks.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      {dayTasks.slice(0, 2).map((task) => {
                        const visualStatus = getTaskVisualStatus(task, todayStr);
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={() => setDraggedTaskId(task.id)}
                            className={cn(
                              "truncate rounded px-1.5 py-0.5 text-[10px] font-medium",
                              STATUS_PILL_STYLES[visualStatus]
                            )}
                            title={task.title}
                          >
                            {task.title}
                          </div>
                        );
                      })}
                      {dayTasks.length > 2 && (
                        <div className="px-1 text-[10px] text-muted-foreground">
                          +{dayTasks.length - 2} more
                        </div>
                      )}
                      {dayEvents.slice(0, 1).map((ev) => (
                        <div
                          key={ev.id}
                          className="truncate rounded border border-border bg-subtle px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {ev.summary}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Date Detail */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{formatDisplayDate(selectedDate)}</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedDateTasks.length}{" "}
              {selectedDateTasks.length === 1 ? "task" : "tasks"} scheduled
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {selectedDateEvents.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Google Calendar Events
              </p>
              <div className="space-y-1.5">
                {selectedDateEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-subtle px-3 py-2 text-xs"
                  >
                    <BidiText text={ev.summary} className="font-medium" />
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span>
                        {ev.allDay
                          ? "All day"
                          : `${ev.start.slice(11, 16)} – ${ev.end.slice(11, 16)}`}
                      </span>
                      {ev.htmlLink && (
                        <a
                          href={ev.htmlLink}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Open in Google Calendar"
                          className="text-primary hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedDateTasks.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No tasks scheduled for {formatDisplayDate(selectedDate)}.
            </p>
          ) : (
            <div className="space-y-2.5">
              {selectedDateTasks.map((task) => {
                const visualStatus = getTaskVisualStatus(task, todayStr);
                return (
                  <div key={task.id} className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <Badge
                        variant={
                          visualStatus === "completed"
                            ? "success"
                            : visualStatus === "overdue"
                              ? "warning"
                              : "default"
                        }
                        className="text-[10px] capitalize"
                      >
                        {visualStatus}
                      </Badge>

                      {gcalConnected && task.scheduled_time && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={syncingTaskId === task.id}
                          onClick={() => void handlePushTaskToCalendar(task)}
                        >
                          {syncingTaskId === task.id
                            ? "Syncing..."
                            : "Push to Google Calendar"}
                        </Button>
                      )}
                    </div>

                    <TaskCard
                      task={task}
                      category={
                        task.category_id
                          ? categoryById.get(task.category_id)
                          : undefined
                      }
                      rescheduleCount={rescheduleCounts.get(task.id) ?? 0}
                      isOverdue={visualStatus === "overdue"}
                      onToggleComplete={(t) => void toggleTaskComplete(t)}
                      onEdit={(t) => {
                        setEditingTask(t);
                        setFormOpen(true);
                      }}
                      onReschedule={(t) => setReschedulingTask(t)}
                      onArchive={(id) => void archiveTask(id)}
                      onDelete={(id) => void deleteTask(id)}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <TaskFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        defaultDate={selectedDate}
      />

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
