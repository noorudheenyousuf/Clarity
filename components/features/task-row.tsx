"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
import { isTopicEntry } from "@/lib/domain/completed";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { BidiText } from "@/components/ui/bidi-text";
import type { Task } from "@/types";

function formatTime(time: string): string {
  const [hh, mm] = time.split(":").map(Number);
  if (hh === undefined || mm === undefined || Number.isNaN(hh + mm)) return time;
  return `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "PM" : "AM"}`;
}

/** Colour of a task: its own card colour, else its goal's. */
export function useTaskAccent() {
  const { cardColors } = useClarity();
  return (task: Task) =>
    getCardColorSpec(
      cardColors[task.id] ?? (task.goal_id ? cardColors[task.goal_id] : null)
    ).hex;
}

interface TaskRowProps {
  task: Task;
  onOpen: (task: Task) => void;
  /** Coloured left edge instead of a dot (planner timeline). */
  edge?: boolean;
  /** Just the title, plus the goal name for goal tasks. */
  titleOnly?: boolean;
}

export function TaskRow({
  task,
  onOpen,
  edge = false,
  titleOnly = false,
}: TaskRowProps) {
  const { goals, milestones, toggleTaskComplete, toggleMilestoneComplete } =
    useClarity();
  // A topic ticked on the Goals page has no task behind it to edit.
  const isTopic = isTopicEntry(task);
  const open = () => {
    if (!isTopic) onOpen(task);
  };
  const toggle = () => {
    const topic = milestones.find((m) => m.id === task.milestone_id);
    if (!isTopic) void toggleTaskComplete(task);
    else if (topic) void toggleMilestoneComplete(topic);
  };
  const accent = useTaskAccent()(task);
  const done = task.status === "completed";
  const goalTitle = goals.find((g) => g.id === task.goal_id)?.title;
  const meta = (
    titleOnly
      ? [goalTitle]
      : [
          task.scheduled_time ? formatTime(task.scheduled_time) : null,
          goalTitle ?? (edge || task.scheduled_time ? null : "Anytime"),
        ]
  )
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      role={isTopic ? undefined : "button"}
      tabIndex={isTopic ? undefined : 0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      style={edge ? { borderLeft: `4px solid ${accent}` } : undefined}
      className={cn(
        "focus-card flex w-full min-w-0 items-center gap-3 px-4 py-3.5",
        !isTopic && "cursor-pointer transition-transform active:scale-[0.985]"
      )}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        aria-label={
          done ? `Mark "${task.title}" pending` : `Mark "${task.title}" done`
        }
        aria-pressed={done}
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          done
            ? "border-success bg-success text-white"
            : "border-check text-transparent hover:border-primary"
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
        {(meta || (!edge && !titleOnly)) && (
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
            {!edge && (
              <span
                aria-hidden="true"
                style={{ backgroundColor: accent }}
                className="h-1.5 w-1.5 shrink-0 rounded-full"
              />
            )}
            <span className="truncate">{meta}</span>
          </p>
        )}
      </div>
    </div>
  );
}
