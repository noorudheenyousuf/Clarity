"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  completedCounts,
  completedDay,
  completedGroupLabel,
  completedItems,
  isTopicEntry,
  openItems,
} from "@/lib/domain/completed";
import { applyGoalOrder } from "@/lib/domain/goal-order";
import { addDaysToDateString } from "@/lib/domain/dates";
import { cn } from "@/lib/utils/cn";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { TaskRow } from "@/components/features/task-row";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import type { Task } from "@/types";

const PAGE_SIZE = 50;

const shortDate = (value: string) =>
  format(new Date(`${value}T00:00:00`), "EEE, d MMM yyyy");

interface Group {
  label: string;
  rows: { task: Task; date: string | null }[];
}

function groupBy(rows: Group["rows"], labelOf: (date: string | null) => string) {
  const groups: Group[] = [];
  for (const row of rows) {
    const label = labelOf(row.date);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.rows.push(row);
    else groups.push({ label, rows: [row] });
  }
  return groups;
}

export function TasksWorkspace() {
  const {
    loading,
    error,
    tasks,
    milestones,
    goals,
    goalOrder,
    profile,
    todayStr,
  } = useClarity();
  const [tab, setTab] = React.useState<"todo" | "completed">("todo");
  const [limit, setLimit] = React.useState(PAGE_SIZE);
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  function openTask(task: Task | null) {
    setSelectedTask(task);
    setSheetOpen(true);
  }
  useAddAction(() => openTask(null));

  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const open = openItems(tasks, milestones, applyGoalOrder(goals, goalOrder));
  const done = completedItems(tasks, milestones, goals).map((task) => ({
    task,
    date: completedDay(task, profile?.timezone),
  }));
  const counts = completedCounts(
    done.map((r) => r.date),
    todayStr
  );

  const groups =
    tab === "todo"
      ? groupBy(
          // Topics have no date; "" marks them apart from undated tasks.
          open.map((task) => ({
            task,
            date: isTopicEntry(task) ? "" : task.scheduled_date,
          })),
          (date) => {
            if (date === "") return "From goals";
            if (date === null) return "No date";
            if (date < todayStr) return "Overdue";
            if (date === todayStr) return "Today";
            if (date === tomorrowStr) return "Tomorrow";
            return "Later";
          }
        )
      : groupBy(done.slice(0, limit), (date) =>
          completedGroupLabel(date!, todayStr)
        );

  return (
    <div className="w-full min-w-0">
      <FocusHeader title="All tasks" backHref="/" />

      <div className="px-5 pt-5 pb-4 md:px-0">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-card p-1 shadow-[var(--card-shadow)]">
          {(
            [
              ["todo", "To do", open.length],
              ["completed", "Completed", done.length],
            ] as const
          ).map(([key, label, total]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "min-h-[40px] rounded-full text-sm font-semibold",
                tab === key ? "bg-accent text-white" : "text-muted-foreground"
              )}
            >
              {label} · {total}
            </button>
          ))}
        </div>

        {tab === "completed" && done.length > 0 && (
          <dl className="focus-card mt-3 grid grid-cols-3 py-3 text-center">
            {(
              [
                ["This week", counts.week],
                ["This month", counts.month],
                ["All time", counts.total],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading tasks...
          </p>
        ) : error ? (
          <p className="py-6 text-center text-sm text-danger">{error}</p>
        ) : groups.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {tab === "todo" ? "Nothing to do." : "No completed tasks yet."}
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="mt-5">
              <h2 className="mb-2.5 text-[15px] font-bold">{group.label}</h2>
              <div className="space-y-2.5">
                {group.rows.map(({ task, date }) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onOpen={openTask}
                    dateLabel={date ? shortDate(date) : undefined}
                  />
                ))}
              </div>
            </section>
          ))
        )}

        {tab === "completed" && done.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
            className="focus-card mt-4 min-h-[46px] w-full text-sm font-semibold text-primary"
          >
            Show older
          </button>
        )}
      </div>

      <FocusTaskSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
      />
    </div>
  );
}
