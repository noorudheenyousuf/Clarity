import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <PhasePlaceholder
      title="Settings"
      description="Profile, daily task capacity, theme, categories, and data export."
      phase="Phase 8"
    />
  );
}
