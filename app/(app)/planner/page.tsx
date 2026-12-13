import type { Metadata } from "next";
import { PlannerWorkspace } from "@/components/features/planner/planner-workspace";

export const metadata: Metadata = { title: "Planner" };

export default function PlannerPage() {
  return <PlannerWorkspace />;
}
