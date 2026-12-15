import type { Metadata } from "next";
import { HabitsWorkspace } from "@/components/features/habits/habits-workspace";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage() {
  return <HabitsWorkspace />;
}
