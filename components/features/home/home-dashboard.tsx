"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Check, ChevronRight, Pencil } from "lucide-react";
import { filterTasksByView } from "@/lib/domain/tasks";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { BidiText } from "@/components/ui/bidi-text";
import { Card } from "@/components/ui/card";
import type { Task } from "@/types";

function formatTaskSchedule(task: Task): string {
  if (!task.scheduled_date) return "Unscheduled";

  const [year, month, day] = task.scheduled_date.split("-").map(Number);
  if (!year || !month || !day) return task.scheduled_date;

  const date = format(new Date(year, month - 1, day), "d MMM yyyy");
  if (!task.scheduled_time) return date;

  const [hours, minutes] = task.scheduled_time.split(":").map(Number);
  if (
    hours === undefined ||
    minutes === undefined ||
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return `${date} · ${task.scheduled_time}`;
  }

  return `${date} · ${format(new Date(2000, 0, 1, hours, minutes), "h:mm a")}`;
}

interface TaskSectionProps {
  title: string;
  tasks: Task[];
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
}

function TaskSection({ title, tasks, onToggle, onEdit }: TaskSectionProps) {
  return (
    <section aria-label={title} className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-xs text-muted-foreground">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
          No tasks scheduled.
        </p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => {
            const isCompleted = task.status === "completed";
            return (
              <li key={task.id}>
                <Card className="flex items-start gap-3 p-3.5">
                  <button
                    type="button"
                    onClick={() => onToggle(task)}
                    aria-label={
                      isCompleted
                        ? `Mark "${task.title}" pending`
                        : `Complete "${task.title}"`
                    }
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isCompleted
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-transparent hover:border-primary"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <BidiText
                      as="p"
                      text={task.title}
                      className={cn(
                        "break-words text-start text-sm font-medium leading-snug",
                        isCompleted && "text-muted-foreground line-through"
                      )}
                    />
                    <p className="text-[11px] leading-4 text-muted-foreground">
                      {formatTaskSchedule(task)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    aria-label={`Edit "${task.title}"`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function HomeDashboard() {
  const { tasks, todayStr, toggleTaskComplete } = useClarity();
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);

  const todayTasks = React.useMemo(
    () => filterTasksByView(tasks, "today", todayStr),
    [tasks, todayStr]
  );
  const tomorrowTasks = React.useMemo(
    () => filterTasksByView(tasks, "tomorrow", todayStr),
    [tasks, todayStr]
  );
  const dateLabel = React.useMemo(() => {
    const [year, month, day] = todayStr.split("-").map(Number);
    return year && month && day
      ? format(new Date(year, month - 1, day), "EEEE, d MMMM yyyy")
      : todayStr;
  }, [todayStr]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
        <p className="text-sm text-muted-foreground">{dateLabel}</p>
      </header>

      <TaskSection
        title="Today"
        tasks={todayTasks}
        onToggle={(task) => void toggleTaskComplete(task)}
        onEdit={setEditingTask}
      />

      <TaskSection
        title="Tomorrow"
        tasks={tomorrowTasks}
        onToggle={(task) => void toggleTaskComplete(task)}
        onEdit={setEditingTask}
      />

      <div className="pt-1 text-center">
        <Link
          href="/tasks?view=all"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-medium text-primary hover:bg-surface"
        >
          View all tasks
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <TaskFormDialog
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        task={editingTask}
      />
    </div>
  );
}
