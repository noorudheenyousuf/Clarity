import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <PhasePlaceholder
      title="Insights"
      description="Completion trends, habit consistency, and weekly review."
      phase="Phase 7"
    />
  );
}
