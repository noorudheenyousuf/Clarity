import * as React from "react";
import type { Metadata } from "next";
import { TasksWorkspace } from "@/components/features/tasks/tasks-workspace";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-10 text-center text-sm text-muted-foreground">
          Loading tasks...
        </div>
      }
    >
      <TasksWorkspace />
    </React.Suspense>
  );
}
