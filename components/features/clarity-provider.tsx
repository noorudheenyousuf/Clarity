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
import { getTodayDateString } from "@/lib/domain/dates";
import type { TaskCreateInput } from "@/lib/domain/schemas";
import type { Category, Goal, Profile, Task, TaskReschedule } from "@/types";

interface ClarityContextValue {
  loading: boolean;
  error: string | null;
  storageMode: "supabase" | "local";
  profile: Profile | null;
  categories: Category[];
  goals: Goal[];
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
