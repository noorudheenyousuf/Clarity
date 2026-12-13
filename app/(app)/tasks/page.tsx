import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <PhasePlaceholder
      title="Tasks"
      description="Today, Tomorrow, Upcoming, Overdue, All, and Completed tasks."
      phase="Phase 2"
    />
  );
}
