"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { getCardColorSpec } from "@/lib/domain/card-colors";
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
  /** Shown before the time, for lists that span several days. */
  dateLabel?: string;
}

export function TaskRow({
  task,
  onOpen,
  edge = false,
  dateLabel,
}: TaskRowProps) {
  const { goals, toggleTaskComplete } = useClarity();
  const accent = useTaskAccent()(task);
  const done = task.status === "completed";
  const goalTitle = goals.find((g) => g.id === task.goal_id)?.title;
  const meta = [
    dateLabel,
    task.scheduled_time ? formatTime(task.scheduled_time) : null,
    goalTitle ?? (edge || dateLabel || task.scheduled_time ? null : "Anytime"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(task);
        }
      }}
      style={edge ? { borderLeft: `4px solid ${accent}` } : undefined}
      className="focus-card flex w-full min-w-0 cursor-pointer items-center gap-3 px-4 py-3.5 transition-transform active:scale-[0.985]"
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
        {(meta || !edge) && (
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
