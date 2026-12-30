"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  CalendarCheck2,
  ChevronRight,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { completedDay, completedItems } from "@/lib/domain/completed";
import { getGreeting } from "@/lib/domain/dates";
import { filterTasksByView } from "@/lib/domain/tasks";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { CompletedSection } from "@/components/features/completed-section";
import { FocusHeader } from "@/components/features/focus-header";
import { useGoalPicks } from "@/components/features/home/use-goal-picks";
import { TaskRow } from "@/components/features/task-row";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import type { Task } from "@/types";

function formatLongDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return format(new Date(y, m - 1, d), "EEEE, d MMMM");
}

const count = (n: number) => `${n} ${n === 1 ? "task" : "tasks"}`;

export function HomeDashboard() {
  const {
    loading,
    error,
    userName,
    profile,
    tasks,
    milestones,
    goals,
    todayStr,
  } = useClarity();
  const picks = useGoalPicks();

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);

  const todayTasks = filterTasksByView(tasks, "today", todayStr).filter(
    (t) => t.status === "pending"
  );
  const doneToday = completedItems(tasks, milestones, goals).filter(
    (t) => completedDay(t, profile?.timezone) === todayStr
  );
  const tomorrowTasks = filterTasksByView(tasks, "tomorrow", todayStr);
  const left = todayTasks.length;
  const total = left + doneToday.length;
  const progress = {
    total,
    completed: doneToday.length,
    percentage: total ? Math.round((doneToday.length / total) * 100) : 0,
  };

  const name = profile?.full_name?.trim() || userName?.trim() || "";
  const greeting = `${getGreeting()}${name ? `, ${name}` : ""}`;

  let headline = "A clear day";
  let detail = "Add one thing you want to get done.";
  if (picks.pickedCount > 0 && progress.completed === 0) {
    headline = `${picks.pickedCount} ${picks.pickedCount === 1 ? "pick" : "picks"} for today`;
    detail = "Nothing was planned, so here are the next steps from your goals.";
  } else if (progress.total > 0 && left === 0) {
    headline = "All done";
    detail = "Everything for today is finished.";
  } else if (progress.total > 0) {
    headline = `${count(left)} to go`;
    detail =
      progress.completed > 0
        ? `${progress.completed} done, keep going.`
        : "Start with the easiest one.";
  }

  function openTask(task: Task | null) {
    setSelectedTask(task);
    setSheetOpen(true);
  }
  useAddAction(() => openTask(null));

  return (
    <div className="w-full min-w-0">
      <FocusHeader title={greeting} eyebrow={formatLongDate(todayStr)} />

      <div className="px-5 pt-5 pb-4 md:px-0">
        <div className="hero-card flex items-center justify-between gap-4 p-5 text-white">
          <div className="min-w-0">
            <p className="text-[19px] font-bold tracking-tight">{headline}</p>
            <p className="mt-1 text-[13px] text-[#C7D6FF]">{detail}</p>
          </div>
          <div
            role="img"
            aria-label={`${progress.completed} of ${progress.total} tasks done today`}
            style={{
              background: `conic-gradient(#fff ${progress.percentage}%, rgba(255,255,255,0.2) 0)`,
            }}
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#1F3A8A] text-sm font-bold">
              {progress.completed}/{progress.total}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="focus-card mt-6 py-10 text-center text-sm text-muted-foreground">
            Loading your day...
          </div>
        ) : error ? (
          <div className="focus-card mt-6 py-8 text-center text-sm text-danger">
            {error}
          </div>
        ) : (
          <div className="mt-6 grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            <section aria-labelledby="today-heading" className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="today-heading" className="text-[17px] font-bold">
                  Today
                </h2>
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
                  {picks.pickedCount > 0 ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      From your goals
                    </>
                  ) : (
                    count(todayTasks.length)
                  )}
                </span>
              </div>

              {picks.failed && (
                <p role="alert" className="mb-3 text-sm text-danger">
                  Could not add tasks from your goals. Please reload to try again.
                </p>
              )}

              {todayTasks.length === 0 ? (
                <div className="focus-card px-4 py-7 text-center">
                  <CalendarCheck2 className="mx-auto mb-2 h-7 w-7 text-primary" />
                  <p className="text-sm text-muted-foreground">
                    {picks.busy ? (
                      "Picking from your goals..."
                    ) : doneToday.length > 0 ? (
                      "All done for today. Well done!"
                    ) : (
                      <>
                        Nothing for today. Add a task, or add topics to your{" "}
                        <Link href="/goals" className="font-semibold text-primary">
                          goals
                        </Link>
                        .
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {todayTasks.map((task) => (
                    <TaskRow key={task.id} task={task} onOpen={openTask} />
                  ))}
                </div>
              )}

              <div className="mt-3 flex gap-2.5">
                {picks.canSwap && (
                  <button
                    type="button"
                    disabled={picks.busy}
                    onClick={picks.swap}
                    className="focus-card flex min-h-[46px] flex-1 items-center justify-center gap-2 text-sm font-semibold text-primary disabled:opacity-50"
                  >
                    <Shuffle className="h-4 w-4" />
                    Other picks
                  </button>
                )}
                <Link
                  href="/tasks"
                  className="focus-card flex min-h-[46px] flex-1 items-center justify-center gap-1 text-sm font-semibold text-primary"
                >
                  View all tasks
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <CompletedSection tasks={doneToday} onOpen={openTask} />
            </section>

            {tomorrowTasks.length > 0 && (
              <section aria-labelledby="tomorrow-heading" className="min-w-0">
                <div className="mb-3 flex items-center justify-between">
                  <h2 id="tomorrow-heading" className="text-[17px] font-bold">
                    Tomorrow
                  </h2>
                  <span className="text-[12.5px] font-semibold text-muted-foreground">
                    {count(tomorrowTasks.length)}
                  </span>
                </div>
                <div className="grid gap-2.5">
                  {tomorrowTasks.map((task) => (
                    <TaskRow key={task.id} task={task} onOpen={openTask} />
                  ))}
                </div>
              </section>
            )}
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
        defaultDate={todayStr}
      />
    </div>
  );
}
