"use client";

import * as React from "react";
import {
  Archive,
  CalendarClock,
  Check,
  Clock,
  Pencil,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatDisplayDate } from "@/lib/domain/dates";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import type { Category, Task } from "@/types";

interface TaskCardProps {
  task: Task;
  category?: Category;
  rescheduleCount?: number;
  isOverdue?: boolean;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onReschedule: (task: Task) => void;
  onArchive: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITY_STYLES = {
  high: "border-danger/30 text-danger bg-danger/10",
  medium: "border-border text-primary bg-surface",
  low: "border-border text-muted-foreground bg-subtle",
} as const;

export function TaskCard({
  task,
  category,
  rescheduleCount = 0,
  isOverdue = false,
  onToggleComplete,
  onEdit,
  onReschedule,
  onArchive,
  onDelete,
}: TaskCardProps) {
  const isCompleted = task.status === "completed";
  const touchStartX = React.useRef<number | null>(null);
  const [swipeOffset, setSwipeOffset] = React.useState(0);

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const currentX = e.touches[0]?.clientX ?? touchStartX.current;
    const delta = currentX - touchStartX.current;
    // Clamp swipe visual offset
    setSwipeOffset(Math.max(-96, Math.min(96, delta)));
  }

  function handleTouchEnd() {
    if (swipeOffset > 68) {
      onToggleComplete(task);
    } else if (swipeOffset < -68) {
      onReschedule(task);
    }
    touchStartX.current = null;
    setSwipeOffset(0);
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
      {/* Mobile swipe hint backdrop */}
      {swipeOffset !== 0 && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 flex items-center px-5 text-xs font-medium",
            swipeOffset > 0
              ? "justify-start bg-success/15 text-success"
              : "justify-end bg-surface text-primary"
          )}
        >
          {swipeOffset > 0
            ? isCompleted
              ? "Undo complete"
              : "Complete"
            : "Reschedule"}
        </div>
      )}

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          swipeOffset !== 0
            ? { transform: `translateX(${swipeOffset}px)` }
            : undefined
        }
        className="relative flex items-start gap-3 bg-card p-3.5 transition-transform"
      >
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-label={
            isCompleted
              ? `Mark "${task.title}" as pending`
              : `Mark "${task.title}" as completed`
          }
          className={cn(
            "mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
            isCompleted
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-transparent hover:border-primary"
          )}
        >
          <Check className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <BidiText
              as="p"
              text={task.title}
              className={cn(
                "text-sm font-medium leading-snug",
                isCompleted && "text-muted-foreground line-through"
              )}
            />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onReschedule(task)}
                aria-label={`Reschedule "${task.title}"`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-primary"
              >
                <CalendarClock className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Edit "${task.title}"`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onArchive(task.id)}
                aria-label={`Archive "${task.title}"`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
              >
                <Archive className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                aria-label={`Delete "${task.title}"`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {task.description && (
            <BidiText
              as="p"
              text={task.description}
              className="line-clamp-2 text-xs text-muted-foreground"
            />
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
                PRIORITY_STYLES[task.priority]
              )}
            >
              {task.priority}
            </span>

            {category && (
              <Badge variant="outline" className="gap-1.5 text-[11px]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                {category.name}
              </Badge>
            )}

            {task.scheduled_date && (
              <Badge
                variant={isOverdue ? "warning" : "outline"}
                className="text-[11px]"
              >
                {formatDisplayDate(task.scheduled_date)}
                {task.scheduled_time ? ` · ${task.scheduled_time.slice(0, 5)}` : ""}
              </Badge>
            )}

            {task.duration_minutes && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <Clock className="h-3 w-3" />
                {task.duration_minutes}m
              </Badge>
            )}

            {rescheduleCount > 0 && (
              <Badge variant="outline" className="text-[11px]">
                Rescheduled {rescheduleCount}×
              </Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
