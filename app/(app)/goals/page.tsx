import type { Metadata } from "next";
import { GoalsWorkspace } from "@/components/features/goals/goals-workspace";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return <GoalsWorkspace />;
}
