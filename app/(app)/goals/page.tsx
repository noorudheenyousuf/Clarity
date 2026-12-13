import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <PhasePlaceholder
      title="Goals"
      description="Long-term goals, milestones, and dynamic progress tracking."
      phase="Phase 3"
    />
  );
}
