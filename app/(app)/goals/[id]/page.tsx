import { GoalDetail } from "@/components/features/goals/goal-detail";

interface GoalDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function GoalDetailPage({ params }: GoalDetailPageProps) {
  const { id } = await params;
  return <GoalDetail goalId={id} />;
}
