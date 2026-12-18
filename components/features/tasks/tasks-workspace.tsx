"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTheme } from "next-themes";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { addDaysToDateString } from "@/lib/domain/dates";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils/cn";
import type { Task } from "@/types";

const GROUP_DOT_COLORS = ["#3B6EB0", "#E08A1E", "#2E9E6B", "#7C5CBF"] as const;

function formatFullDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return format(new Date(y, m - 1, d), "d MMMM yyyy");
}

function getGroupLabel(dateStr: string, todayStr: string, tomorrowStr: string): string {
  if (dateStr === todayStr) return "Today";
  if (dateStr === tomorrowStr) return "Tomorrow";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return format(new Date(y, m - 1, d), "EEEE");
}

export function TasksWorkspace() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const { loading, error, tasks, cardColors, todayStr } = useClarity();
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);

  const tomorrowStr = React.useMemo(
    () => addDaysToDateString(todayStr, 1),
    [todayStr]
  );

  const activeTasks = React.useMemo(
    () =>
      tasks.filter(
        (t) =>
          !t.deleted_at &&
          !t.archived_at &&
          t.scheduled_date !== todayStr &&
          t.scheduled_date !== tomorrowStr
      ),
    [tasks, todayStr, tomorrowStr]
  );

  const groups = React.useMemo(() => {
    const dated = activeTasks
      .filter((t) => t.scheduled_date !== null)
      .sort((a, b) =>
        (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? "")
      );
    const undated = activeTasks.filter((t) => t.scheduled_date === null);

    const dateOrder: string[] = [];
    for (const t of dated) {
      if (t.scheduled_date && !dateOrder.includes(t.scheduled_date)) {
        dateOrder.push(t.scheduled_date);
      }
    }

    const result: Array<{
      key: string;
      title: string;
      color: string;
      items: Task[];
    }> = dateOrder.map((d, idx) => ({
      key: d,
      title: getGroupLabel(d, todayStr, tomorrowStr),
      color: GROUP_DOT_COLORS[idx % GROUP_DOT_COLORS.length]!,
      items: dated.filter((t) => t.scheduled_date === d),
    }));

    if (undated.length > 0) {
      result.push({
        key: "random",
        title: "Random",
        color: "#64748B",
        items: undated,
      });
    }

    return result;
  }, [activeTasks, todayStr, tomorrowStr]);

  const totalLabel = `${activeTasks.length} ${
    activeTasks.length === 1 ? "task" : "tasks"
  } in total`;

  return (
    <div>
      <FocusHeader title="All tasks" subtitle={totalLabel} backHref="/" />

      <div className="space-y-6 px-4 pt-6 pb-8 md:px-0">
        {loading ? (
          <div className="focus-card py-10 text-center text-sm text-muted-foreground">
            Loading tasks...
          </div>
        ) : error ? (
          <div className="focus-card py-8 text-center text-sm text-danger">
            {error}
          </div>
        ) : groups.length === 0 ? (
          <div className="focus-card py-10 text-center text-sm text-muted-foreground">
            No tasks yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
            {groups.map((group) => (
              <section key={group.key} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[17px] font-semibold">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                    <span>{group.title}</span>
                  </h2>
                  <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "task" : "tasks"}
                  </span>
                </div>

                <div className="grid gap-2.5">
                  {group.items.map((task) => {
                    const colorSpec = getCardColorSpec(cardColors[task.id]);
                    const tint = isDark
                      ? colorSpec.tintDark
                      : colorSpec.tintLight;
                    const border = isDark
                      ? colorSpec.borderDark
                      : colorSpec.borderLight;

                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => {
                          setSelectedTask(task);
                          setSheetOpen(true);
                        }}
                        style={{ backgroundColor: tint, borderColor: border }}
                        className="focus-card flex w-full flex-col gap-0.5 px-4 py-3.5 text-left transition-transform active:scale-[0.985]"
                      >
                        <BidiText
                          as="span"
                          text={task.title}
                          className={cn(
                            "text-[15px] font-semibold",
                            task.status === "completed" &&
                              "text-muted-foreground line-through"
                          )}
                        />
                        <span className="min-h-[15px] text-xs text-muted-foreground">
                          {task.scheduled_date
                            ? formatFullDate(task.scheduled_date)
                            : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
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
