"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import {
  applyTaskFilters,
  filterTasksByView,
  type TaskView,
} from "@/lib/domain/tasks";
import { addDaysToDateString } from "@/lib/domain/dates";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { TaskCard } from "@/components/features/tasks/task-card";
import { TaskFormDialog } from "@/components/features/tasks/task-form-dialog";
import { RescheduleDialog } from "@/components/features/tasks/reschedule-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Priority, Task } from "@/types";

const VIEW_TABS: ReadonlyArray<{ id: TaskView; label: string }> = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "upcoming", label: "Upcoming" },
  { id: "overdue", label: "Overdue" },
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
];

export function TasksWorkspace() {
  const searchParams = useSearchParams();
  const initialView = (searchParams.get("view") as TaskView | null) ?? "today";

  const {
    loading,
    error,
    tasks,
    categories,
    reschedules,
    todayStr,
    toggleTaskComplete,
    archiveTask,
    deleteTask,
  } = useClarity();

  const [activeView, setActiveView] = React.useState<TaskView>(
    VIEW_TABS.some((v) => v.id === initialView) ? initialView : "today"
  );
  const [search, setSearch] = React.useState("");
  const [priorityFilter, setPriorityFilter] = React.useState<Priority | "all">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [reschedulingTask, setReschedulingTask] = React.useState<Task | null>(
    null
  );

  React.useEffect(() => {
    const paramView = searchParams.get("view") as TaskView | null;
    if (paramView && VIEW_TABS.some((v) => v.id === paramView)) {
      setActiveView(paramView);
    }
  }, [searchParams]);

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

  const viewCounts = React.useMemo(() => {
    const counts = new Map<TaskView, number>();
    for (const tab of VIEW_TABS) {
      counts.set(tab.id, filterTasksByView(tasks, tab.id, todayStr).length);
    }
    return counts;
  }, [tasks, todayStr]);

  const visibleTasks = React.useMemo(() => {
    const byView = filterTasksByView(tasks, activeView, todayStr);
    return applyTaskFilters(byView, {
      search,
      priority: priorityFilter,
      categoryId: categoryFilter,
    });
  }, [tasks, activeView, todayStr, search, priorityFilter, categoryFilter]);

  const defaultNewDate =
    activeView === "today"
      ? todayStr
      : activeView === "tomorrow"
        ? addDaysToDateString(todayStr, 1)
        : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            Schedule deliberately. Unfinished tasks stay visible until resolved.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* View Tabs */}
      <div
        role="tablist"
        aria-label="Task views"
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        {VIEW_TABS.map((tab) => {
          const active = activeView === tab.id;
          const count = viewCounts.get(tab.id) ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveView(tab.id)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-surface"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs",
                  active
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-subtle text-muted-foreground"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            aria-label="Search tasks"
          />
        </div>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as Priority | "all")
          }
          className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="flex min-h-[44px] w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Task List States */}
      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading tasks...
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-danger">
            {error}
          </CardContent>
        </Card>
      ) : visibleTasks.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No tasks in {VIEW_TABS.find((v) => v.id === activeView)?.label}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {search || priorityFilter !== "all" || categoryFilter !== "all"
                ? "Try clearing your search or filters."
                : "Create a task or schedule one when you are ready."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {visibleTasks.map((task) => {
            const isOverdue =
              task.status === "pending" &&
              task.scheduled_date !== null &&
              task.scheduled_date < todayStr;

            return (
              <TaskCard
                key={task.id}
                task={task}
                category={
                  task.category_id
                    ? categoryById.get(task.category_id)
                    : undefined
                }
                rescheduleCount={rescheduleCounts.get(task.id) ?? 0}
                isOverdue={isOverdue}
                onToggleComplete={(t) => void toggleTaskComplete(t)}
                onEdit={(t) => {
                  setEditingTask(t);
                  setFormOpen(true);
                }}
                onReschedule={(t) => setReschedulingTask(t)}
                onArchive={(id) => void archiveTask(id)}
                onDelete={(id) => void deleteTask(id)}
              />
            );
          })}
        </div>
      )}

      <TaskFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        defaultDate={defaultNewDate}
      />

      <RescheduleDialog
        task={reschedulingTask}
        onClose={() => setReschedulingTask(null)}
      />
    </div>
  );
}
