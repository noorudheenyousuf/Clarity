"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { TaskRow } from "@/components/features/task-row";
import type { Task } from "@/types";

interface CompletedSectionProps {
  tasks: Task[];
  onOpen: (task: Task) => void;
  edge?: boolean;
}

/** "Completed · n" row that unfolds the day's finished tasks in place. */
export function CompletedSection({ tasks, onOpen, edge }: CompletedSectionProps) {
  const [open, setOpen] = React.useState(false);
  if (tasks.length === 0) return null;

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center gap-2 px-1 text-sm font-semibold text-muted-foreground"
      >
        <CheckCircle2 className="h-[18px] w-[18px] text-success" />
        Completed · {tasks.length}
        <ChevronDown
          className={cn(
            "ml-auto h-4 w-4 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div className="mt-1 space-y-2.5">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onOpen={onOpen} edge={edge} />
          ))}
        </div>
      )}
    </div>
  );
}
