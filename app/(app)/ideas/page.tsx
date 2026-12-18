import type { Metadata } from "next";
import { IdeasWorkspace } from "@/components/features/ideas/ideas-workspace";

export const metadata: Metadata = { title: "Ideas" };

export default function IdeasPage() {
  return <IdeasWorkspace />;
}
