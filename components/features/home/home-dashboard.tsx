"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useTheme } from "next-themes";
import {
  CalendarCheck2,
  Check,
  ChevronRight,
  Clock,
  Plus,
  Sunrise,
} from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { getGreeting } from "@/lib/domain/dates";
import { filterTasksByView, getTodayProgress } from "@/lib/domain/tasks";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import { BidiText } from "@/components/ui/bidi-text";
import type { Task } from "@/types";

function formatLongDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return format(new Date(y, m - 1, d), "EEEE, d MMMM yyyy");
}

function formatTimeDisplay(timeStr: string | null): string {
  if (!timeStr) return "Anytime";
  const [hhRaw, mmRaw] = timeStr.split(":");
  const hh = Number(hhRaw);
  const mm = Number(mmRaw);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
  const suffix = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export function HomeDashboard() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const {
    loading,
    error,
    userName,
    profile,
    tasks,
    cardColors,
    todayStr,
    toggleTaskComplete,
  } = useClarity();

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);

  const todayTasks = React.useMemo(
    () => filterTasksByView(tasks, "today", todayStr),
    [tasks, todayStr]
  );

  const tomorrowTasks = React.useMemo(
    () => filterTasksByView(tasks, "tomorrow", todayStr),
    [tasks, todayStr]
  );

  const progress = React.useMemo(
    () => getTodayProgress(tasks, todayStr),
    [tasks, todayStr]
  );

  const displayName =
    profile?.full_name?.trim() || userName?.trim() || "";
  const greeting = `${getGreeting()}${displayName ? `, ${displayName}` : ""}`;

  function openNewTask() {
    setSelectedTask(null);
    setSheetOpen(true);
  }

  function openEditTask(task: Task) {
    setSelectedTask(task);
    setSheetOpen(true);
  }

  function renderTaskCard(task: Task) {
    const done = task.status === "completed";
    const colorSpec = getCardColorSpec(cardColors[task.id]);
    const tint = isDark ? colorSpec.tintDark : colorSpec.tintLight;
    const border = isDark ? colorSpec.borderDark : colorSpec.borderLight;

    return (
      <div
        key={task.id}
        role="button"
        tabIndex={0}
        onClick={() => openEditTask(task)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openEditTask(task);
          }
        }}
        style={{ backgroundColor: tint, borderColor: border }}
        className="focus-card flex w-full min-w-0 cursor-pointer items-center gap-3.5 px-4 py-3.5 transition-transform active:scale-[0.985]"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleTaskComplete(task);
          }}
          aria-label={
            done ? `Mark "${task.title}" pending` : `Mark "${task.title}" done`
          }
          aria-pressed={done}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
            done
              ? "border-[#2E9E6B] bg-[#2E9E6B] text-white"
              : "border-[#B6C4D8] bg-card text-transparent hover:border-primary"
          )}
        >
          <Check className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <BidiText
            as="p"
            text={task.title}
            className={cn(
              "truncate text-[15px] font-semibold",
              done && "text-muted-foreground line-through"
            )}
          />
          <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {formatTimeDisplay(task.scheduled_time)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <FocusHeader
        title="Focus"
        subtitle="Clarity over brain fog"
        tallBottom
      />

      {/* Overlapping Green Greeting Card (Focus_Today_v4.html) */}
      <div
        style={{
          background: "linear-gradient(135deg, #1A9455, #116B3C)",
          borderColor: "#4CC584",
          boxShadow:
            "0 1px 2px rgba(6,60,32,0.2), 0 12px 28px rgba(17,107,60,0.36)",
        }}
        className="relative z-10 mx-4 -mt-7 flex items-center justify-between gap-4 rounded-[18px] border px-4 py-3.5 text-white md:mx-0 md:mt-5 md:px-6 md:py-5"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-[#D8F5E4] md:text-sm">
            {formatLongDate(todayStr)}
          </p>
          <h2 className="mt-0.5 truncate text-[17px] font-semibold text-white md:text-xl">
            {greeting}
          </h2>
        </div>

        <div
          role="img"
          aria-label={`${progress.percentage} percent of today's tasks done`}
          style={{
            background: `conic-gradient(#FFFFFF ${progress.percentage}%, rgba(255,255,255,0.3) 0)`,
          }}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
        >
          <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[#12763F] text-xs font-semibold text-white">
            {progress.percentage}%
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="min-w-0 px-4 pt-6 pb-4 md:px-0 md:pt-7">
        {loading ? (
          <div className="focus-card py-10 text-center text-sm text-muted-foreground">
            Loading your day...
          </div>
        ) : error ? (
          <div className="focus-card py-8 text-center text-sm text-danger">
            {error}
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            {/* TODAY Section */}
            <section aria-labelledby="today-heading" className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="today-heading"
                  className="flex items-center gap-2 text-[17px] font-semibold md:text-lg"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3B6EB0]" />
                  <span>Today</span>
                </h3>
                <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {todayTasks.length}{" "}
                  {todayTasks.length === 1 ? "task" : "tasks"}
                </span>
              </div>

              {todayTasks.length === 0 ? (
                <div className="focus-card border-[#BFD6F3] bg-gradient-to-b from-card to-surface px-4 py-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_28px_rgba(37,73,127,0.16)] dark:border-border">
                  <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#D6E6FA] text-[#25497F] dark:bg-surface dark:text-primary">
                    <CalendarCheck2 className="h-6 w-6" />
                  </div>
                  <h4 className="text-base font-semibold">Plan your day</h4>
                  <p className="mt-0.5 mb-3.5 text-sm text-muted-foreground">
                    Nothing scheduled for today yet.
                  </p>
                  <button
                    type="button"
                    onClick={openNewTask}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-[0_4px_10px_rgba(59,110,176,0.4)] transition-transform active:scale-95"
                  >
                    <Plus className="h-4 w-4" />
                    Add task
                  </button>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {todayTasks.map((task) => renderTaskCard(task))}
                </div>
              )}
            </section>

            {/* TOMORROW Section */}
            <section aria-labelledby="tomorrow-heading" className="min-w-0">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="tomorrow-heading"
                  className="flex items-center gap-2 text-[17px] font-semibold md:text-lg"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E08A1E]" />
                  <span>Tomorrow</span>
                </h3>
                <span className="rounded-full bg-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {tomorrowTasks.length}{" "}
                  {tomorrowTasks.length === 1 ? "task" : "tasks"}
                </span>
              </div>

              {tomorrowTasks.length === 0 ? (
                <div className="focus-card flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#FDF0DC] text-[#A8620F]">
                    <Sunrise className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold">
                      A clear day ahead
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      Add something to get a head start.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {tomorrowTasks.map((task) => renderTaskCard(task))}
                </div>
              )}
            </section>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/tasks"
            prefetch={true}
            className="inline-flex min-h-[44px] items-center gap-1 text-[15px] font-semibold text-primary hover:underline"
          >
            <span>View all tasks</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Floating "+" Add Task Button */}
      <button
        type="button"
        onClick={openNewTask}
        aria-label="Add task"
        className="fixed right-4 bottom-24 z-30 flex h-[54px] w-[54px] items-center justify-center rounded-[18px] bg-primary text-white shadow-[0_8px_18px_rgba(59,110,176,0.5)] transition-transform hover:opacity-95 active:scale-95 md:right-8 md:bottom-8"
      >
        <Plus className="h-7 w-7" />
      </button>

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
