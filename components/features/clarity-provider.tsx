"use client";

import * as React from "react";
import {
  archiveTaskRecord,
  createTaskRecord,
  loadClaritySnapshot,
  rescheduleTaskRecord,
  softDeleteTaskRecord,
  toggleTaskCompleteRecord,
  updateTaskRecord,
  type ClaritySnapshot,
} from "@/lib/db/clarity-store";
import {
  archiveOrDeleteGoalRecord,
  createCategoryRecord,
  createGoalRecord,
  createMilestoneRecord,
  linkTaskToGoalRecord,
  reorderMilestoneRecord,
  softDeleteCategoryRecord,
  softDeleteMilestoneRecord,
  toggleMilestoneCompleteRecord,
  updateGoalRecord,
} from "@/lib/db/clarity-goals-store";
import { getTodayDateString } from "@/lib/domain/dates";
import type {
  CategoryCreateInput,
  GoalCreateInput,
  MilestoneCreateInput,
  TaskCreateInput,
} from "@/lib/domain/schemas";
import type {
  Category,
  Goal,
  Milestone,
  Profile,
  Task,
  TaskReschedule,
} from "@/types";

interface ClarityContextValue {
  loading: boolean;
  error: string | null;
  storageMode: "supabase" | "local";
  profile: Profile | null;
  categories: Category[];
  goals: Goal[];
  milestones: Milestone[];
  tasks: Task[];
  reschedules: TaskReschedule[];
  todayStr: string;
  dailyCapacity: number;
  refresh: () => Promise<void>;
  createTask: (input: TaskCreateInput) => Promise<Task>;
  updateTask: (taskId: string, updates: Partial<TaskCreateInput>) => Promise<void>;
  toggleTaskComplete: (task: Task) => Promise<void>;
  rescheduleTask: (
    task: Task,
    toDate: string,
    toTime?: string | null
  ) => Promise<void>;
  archiveTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  createGoal: (input: GoalCreateInput) => Promise<Goal>;
  updateGoal: (goalId: string, updates: Partial<GoalCreateInput>) => Promise<void>;
  archiveGoal: (goalId: string) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  createMilestone: (input: MilestoneCreateInput) => Promise<void>;
  toggleMilestoneComplete: (milestone: Milestone) => Promise<void>;
  reorderMilestone: (
    milestoneId: string,
    direction: "up" | "down",
    goalId: string
  ) => Promise<void>;
  deleteMilestone: (milestoneId: string) => Promise<void>;
  linkTaskToGoal: (
    taskId: string,
    goalId: string | null,
    milestoneId?: string | null
  ) => Promise<void>;
  createCategory: (input: CategoryCreateInput) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
}

const ClarityContext = React.createContext<ClarityContextValue | null>(null);

export function ClarityProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = React.useState<ClaritySnapshot | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadClaritySnapshot();
      setSnapshot(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your Clarity data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const createTask = React.useCallback(
    async (input: TaskCreateInput) => {
      if (!snapshot) throw new Error("Data is still loading.");
      const res = await createTaskRecord(input, snapshot);
      setSnapshot(res.snapshot);
      return res.task;
    },
    [snapshot]
  );

  const updateTask = React.useCallback(
    async (taskId: string, updates: Partial<TaskCreateInput>) => {
      if (!snapshot) return;
      const next = await updateTaskRecord(taskId, updates, snapshot);
      setSnapshot(next);
    },
    [snapshot]
  );

  const toggleTaskComplete = React.useCallback(
    async (task: Task) => {
      if (!snapshot) return;
      const next = await toggleTaskCompleteRecord(task, snapshot);
      setSnapshot(next);
    },
    [snapshot]
  );

  const rescheduleTask = React.useCallback(
    async (task: Task, toDate: string, toTime: string | null = task.scheduled_time) => {
      if (!snapshot) return;
      const next = await rescheduleTaskRecord(task, toDate, toTime, snapshot);
      setSnapshot(next);
    },
    [snapshot]
  );

  const archiveTask = React.useCallback(
    async (taskId: string) => {
      if (!snapshot) return;
      const next = await archiveTaskRecord(taskId, snapshot);
      setSnapshot(next);
    },
    [snapshot]
  );

  const deleteTask = React.useCallback(
    async (taskId: string) => {
      if (!snapshot) return;
      const next = await softDeleteTaskRecord(taskId, snapshot);
      setSnapshot(next);
    },
    [snapshot]
  );

  const createGoal = React.useCallback(
    async (input: GoalCreateInput) => {
      if (!snapshot) throw new Error("Data is still loading.");
      const res = await createGoalRecord(input, snapshot);
      setSnapshot(res.snapshot);
      return res.goal;
    },
    [snapshot]
  );

  const updateGoal = React.useCallback(
    async (goalId: string, updates: Partial<GoalCreateInput>) => {
      if (!snapshot) return;
      setSnapshot(await updateGoalRecord(goalId, updates, snapshot));
    },
    [snapshot]
  );

  const archiveGoal = React.useCallback(
    async (goalId: string) => {
      if (!snapshot) return;
      setSnapshot(await archiveOrDeleteGoalRecord(goalId, "archive", snapshot));
    },
    [snapshot]
  );

  const deleteGoal = React.useCallback(
    async (goalId: string) => {
      if (!snapshot) return;
      setSnapshot(await archiveOrDeleteGoalRecord(goalId, "delete", snapshot));
    },
    [snapshot]
  );

  const createMilestone = React.useCallback(
    async (input: MilestoneCreateInput) => {
      if (!snapshot) return;
      setSnapshot(await createMilestoneRecord(input, snapshot));
    },
    [snapshot]
  );

  const toggleMilestoneComplete = React.useCallback(
    async (milestone: Milestone) => {
      if (!snapshot) return;
      setSnapshot(await toggleMilestoneCompleteRecord(milestone, snapshot));
    },
    [snapshot]
  );

  const reorderMilestone = React.useCallback(
    async (milestoneId: string, direction: "up" | "down", goalId: string) => {
      if (!snapshot) return;
      setSnapshot(
        await reorderMilestoneRecord(milestoneId, direction, goalId, snapshot)
      );
    },
    [snapshot]
  );

  const deleteMilestone = React.useCallback(
    async (milestoneId: string) => {
      if (!snapshot) return;
      setSnapshot(await softDeleteMilestoneRecord(milestoneId, snapshot));
    },
    [snapshot]
  );

  const linkTaskToGoal = React.useCallback(
    async (
      taskId: string,
      goalId: string | null,
      milestoneId: string | null = null
    ) => {
      if (!snapshot) return;
      setSnapshot(
        await linkTaskToGoalRecord(taskId, goalId, milestoneId, snapshot)
      );
    },
    [snapshot]
  );

  const createCategory = React.useCallback(
    async (input: CategoryCreateInput) => {
      if (!snapshot) return;
      setSnapshot(await createCategoryRecord(input, snapshot));
    },
    [snapshot]
  );

  const deleteCategory = React.useCallback(
    async (categoryId: string) => {
      if (!snapshot) return;
      setSnapshot(await softDeleteCategoryRecord(categoryId, snapshot));
    },
    [snapshot]
  );

  const timezone = snapshot?.profile?.timezone ?? null;
  const todayStr = getTodayDateString(timezone);
  const dailyCapacity = snapshot?.profile?.daily_task_capacity ?? 5;

  const value: ClarityContextValue = {
    loading,
    error,
    storageMode: snapshot?.storageMode ?? "local",
    profile: snapshot?.profile ?? null,
    categories: snapshot?.categories ?? [],
    goals: snapshot?.goals ?? [],
    milestones: snapshot?.milestones ?? [],
    tasks: snapshot?.tasks ?? [],
    reschedules: snapshot?.reschedules ?? [],
    todayStr,
    dailyCapacity,
    refresh,
    createTask,
    updateTask,
    toggleTaskComplete,
    rescheduleTask,
    archiveTask,
    deleteTask,
    createGoal,
    updateGoal,
    archiveGoal,
    deleteGoal,
    createMilestone,
    toggleMilestoneComplete,
    reorderMilestone,
    deleteMilestone,
    linkTaskToGoal,
    createCategory,
    deleteCategory,
  };

  return (
    <ClarityContext.Provider value={value}>{children}</ClarityContext.Provider>
  );
}

export function useClarity(): ClarityContextValue {
  const ctx = React.useContext(ClarityContext);
  if (!ctx) {
    throw new Error("useClarity must be used inside ClarityProvider");
  }
  return ctx;
}
