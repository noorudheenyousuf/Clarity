import type { Metadata } from "next";
import { AssistantWorkspace } from "@/components/features/assistant/assistant-workspace";

export const metadata: Metadata = { title: "Assistant" };

export default function AssistantPage() {
  return <AssistantWorkspace />;
}
