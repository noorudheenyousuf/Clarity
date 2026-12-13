import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Planner" };

export default function PlannerPage() {
  return (
    <PhasePlaceholder
      title="Planner"
      description="Monthly, weekly, and daily schedule with Google Calendar sync."
      phase="Phase 4"
    />
  );
}
