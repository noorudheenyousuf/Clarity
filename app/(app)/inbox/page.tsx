import type { Metadata } from "next";
import { PhasePlaceholder } from "@/components/features/phase-placeholder";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <PhasePlaceholder
      title="Inbox"
      description="Capture unorganized thoughts and convert them into tasks or goals."
      phase="Phase 5"
    />
  );
}
