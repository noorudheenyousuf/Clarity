"use client";

import * as React from "react";
import {
  archiveTaskRecord,
  createTaskRecord,
  loadClaritySnapshot,
  rescheduleTaskRecord,
  saveGoalOrderRecord,
  saveMemoriesRecord,
  deleteTaskRecord,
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
  deleteMilestoneRecord,
  toggleMilestoneCompleteRecord,
  updateGoalRecord,
  updateMilestoneRecord,
} from "@/lib/db/clarity-goals-store";
import {
  createInboxItemRecord,
  markInboxItemConvertedRecord,
  deleteInboxItemRecord,
  toggleArchiveInboxItemRecord,
  updateInboxItemRecord,
} from "@/lib/db/clarity-inbox-store";
import {
  createHabitRecord,
  softDeleteHabitRecord,
  toggleArchiveHabitRecord,
  toggleHabitCompletionRecord,
} from "@/lib/db/clarity-habits-store";
import {
  readCardColorsMap,
  writeCardColorForId,
  type CardColorKey,
} from "@/lib/domain/card-colors";
import {
  MAX_MEMORIES,
  MAX_MEMORY_LENGTH,
} from "@/lib/domain/assistant-actions";
import { getTodayDateString } from "@/lib/domain/dates";
import type {
  CategoryCreateInput,
  GoalCreateInput,
  HabitCreateInput,
  InboxItemCreateInput,
  MilestoneCreateInput,
  TaskCreateInput,
} from "@/lib/domain/schemas";
import type {
  Category,
  Goal,
  Habit,
  HabitCompletion,
  InboxItem,
  Milestone,
  Profile,
  Task,
  TaskReschedule,
} from "@/types";

interface ClarityContextValue {
  loading: boolean;
  error: string | null;
  storageMode: "supabase" | "local";
  userEmail: string | null;
  userName: string | null;
  userAvatar: string | null;
  memories: string[];
  addMemory: (text: string) => Promise<void>;
  removeMemory: (text: string) => Promise<void>;
  profile: Profile | null;
  categories: Category[];
  goals: Goal[];
  goalOrder: string[];
  setGoalOrder: (goalOrder: string[]) => Promise<void>;
  milestones: Milestone[];
  tasks: Task[];
  reschedules: TaskReschedule[];
  inboxItems: InboxItem[];
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  cardColors: Record<string, CardColorKey>;
  setCardColor: (id: string, color: CardColorKey) => void;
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
  updateMilestone: (
    milestoneId: string,
    updates: { title?: string; completed?: boolean; order?: number }
  ) => Promise<void>;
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
  createInboxItem: (input: InboxItemCreateInput) => Promise<void>;
  updateInboxItem: (itemId: string, text: string) => Promise<void>;
  toggleArchiveInboxItem: (itemId: string, archived: boolean) => Promise<void>;
  markInboxItemConverted: (itemId: string, convertedTo: string) => Promise<void>;
  deleteInboxItem: (itemId: string) => Promise<void>;
  createHabit: (input: HabitCreateInput) => Promise<void>;
  toggleArchiveHabit: (habitId: string, archived: boolean) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  toggleHabitCompletion: (habitId: string, dateStr: string) => Promise<void>;
}

const ClarityContext = React.createContext<ClarityContextValue | null>(null);

export function ClarityProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = React.useState<ClaritySnapshot | null>(null);
  const snapshotRef = React.useRef<ClaritySnapshot | null>(null);
  const [cardColors, setCardColors] = React.useState<Record<string, CardColorKey>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCardColors(readCardColorsMap());
  }, []);

  const setCardColor = React.useCallback((id: string, color: CardColorKey) => {
    const next = writeCardColorForId(id, color);
    setCardColors(next);
  }, []);

  const commitSnapshot = React.useCallback((next: ClaritySnapshot | null) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadClaritySnapshot();
      commitSnapshot(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your Clarity data."
      );
    } finally {
      setLoading(false);
    }
  }, [commitSnapshot]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const setGoalOrder = React.useCallback(
    async (goalOrder: string[]) => {
      const current = snapshotRef.current;
      if (!current) return;
      // Show the new order at once; put the old one back if saving fails.
      commitSnapshot({ ...current, goalOrder });
      try {
        await saveGoalOrderRecord(goalOrder, current);
      } catch (err) {
        const latest = snapshotRef.current;
        if (latest) {
          commitSnapshot({ ...latest, goalOrder: current.goalOrder });
        }
        throw err;
      }
    },
    [commitSnapshot]
  );

  const changeMemories = React.useCallback(
    async (change: (memories: string[]) => string[]) => {
      const current = snapshotRef.current;
      if (!current) return;
      const memories = change(current.memories ?? []);
      await saveMemoriesRecord(memories, current);
      const latest = snapshotRef.current;
      if (latest) commitSnapshot({ ...latest, memories });
    },
    [commitSnapshot]
  );

  // Kept small: in Supabase this lives in the sign-in token.
  const addMemory = React.useCallback(
    (text: string) =>
      changeMemories((list) => {
        const value = text.trim().slice(0, MAX_MEMORY_LENGTH);
        if (!value || list.includes(value)) return list;
        return [...list, value].slice(-MAX_MEMORIES);
      }),
    [changeMemories]
  );

  const removeMemory = React.useCallback(
    (text: string) =>
      changeMemories((list) => list.filter((m) => m !== text)),
    [changeMemories]
  );

  const createTask = React.useCallback(
    async (input: TaskCreateInput) => {
      const current = snapshotRef.current;
      if (!current) throw new Error("Data is still loading.");
      const res = await createTaskRecord(input, current);
      commitSnapshot(res.snapshot);
      return res.task;
    },
    [commitSnapshot]
  );

  const updateTask = React.useCallback(
    async (taskId: string, updates: Partial<TaskCreateInput>) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await updateTaskRecord(taskId, updates, current));
    },
    [commitSnapshot]
  );

  const toggleTaskComplete = React.useCallback(
    async (task: Task) => {
      const current = snapshotRef.current;
      if (!current) return;
      const next = await toggleTaskCompleteRecord(task, current);
      commitSnapshot(next);

      // Keep the linked goal topic in step with its tasks.
      const topic = next.milestones.find((m) => m.id === task.milestone_id);
      if (!topic) return;
      const completed = !next.tasks.some(
        (t) =>
          t.milestone_id === topic.id &&
          !t.deleted_at &&
          !t.archived_at &&
          t.status === "pending"
      );
      if (topic.completed !== completed) {
        commitSnapshot(
          await updateMilestoneRecord(topic.id, { completed }, next)
        );
      }
    },
    [commitSnapshot]
  );

  const rescheduleTask = React.useCallback(
    async (task: Task, toDate: string, toTime: string | null = task.scheduled_time) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await rescheduleTaskRecord(task, toDate, toTime, current));
    },
    [commitSnapshot]
  );

  const archiveTask = React.useCallback(
    async (taskId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await archiveTaskRecord(taskId, current));
    },
    [commitSnapshot]
  );

  const deleteTask = React.useCallback(
    async (taskId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await deleteTaskRecord(taskId, current));
    },
    [commitSnapshot]
  );

  const createGoal = React.useCallback(
    async (input: GoalCreateInput) => {
      const current = snapshotRef.current;
      if (!current) throw new Error("Data is still loading.");
      const res = await createGoalRecord(input, current);
      commitSnapshot(res.snapshot);
      return res.goal;
    },
    [commitSnapshot]
  );

  const updateGoal = React.useCallback(
    async (goalId: string, updates: Partial<GoalCreateInput>) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await updateGoalRecord(goalId, updates, current));
    },
    [commitSnapshot]
  );

  const archiveGoal = React.useCallback(
    async (goalId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await archiveOrDeleteGoalRecord(goalId, "archive", current));
    },
    [commitSnapshot]
  );

  const deleteGoal = React.useCallback(
    async (goalId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await archiveOrDeleteGoalRecord(goalId, "delete", current));
    },
    [commitSnapshot]
  );

  const createMilestone = React.useCallback(
    async (input: MilestoneCreateInput) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await createMilestoneRecord(input, current));
    },
    [commitSnapshot]
  );

  const updateMilestone = React.useCallback(
    async (
      milestoneId: string,
      updates: { title?: string; completed?: boolean; order?: number }
    ) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await updateMilestoneRecord(milestoneId, updates, current)
      );
    },
    [commitSnapshot]
  );

  const toggleMilestoneComplete = React.useCallback(
    async (milestone: Milestone) => {
      const current = snapshotRef.current;
      if (!current) return;
      let next = await toggleMilestoneCompleteRecord(milestone, current);
      commitSnapshot(next);

      // Ticking a topic also finishes the task planned for it today.
      if (milestone.completed) return;
      const today = getTodayDateString(current.profile?.timezone ?? null);
      for (const task of next.tasks) {
        if (
          task.milestone_id === milestone.id &&
          !task.deleted_at &&
          task.status === "pending" &&
          task.scheduled_date === today
        ) {
          next = await toggleTaskCompleteRecord(task, next);
          commitSnapshot(next);
        }
      }
    },
    [commitSnapshot]
  );

  const reorderMilestone = React.useCallback(
    async (milestoneId: string, direction: "up" | "down", goalId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await reorderMilestoneRecord(milestoneId, direction, goalId, current)
      );
    },
    [commitSnapshot]
  );

  const deleteMilestone = React.useCallback(
    async (milestoneId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await deleteMilestoneRecord(milestoneId, current));
    },
    [commitSnapshot]
  );

  const linkTaskToGoal = React.useCallback(
    async (
      taskId: string,
      goalId: string | null,
      milestoneId: string | null = null
    ) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await linkTaskToGoalRecord(taskId, goalId, milestoneId, current)
      );
    },
    [commitSnapshot]
  );

  const createCategory = React.useCallback(
    async (input: CategoryCreateInput) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await createCategoryRecord(input, current));
    },
    [commitSnapshot]
  );

  const deleteCategory = React.useCallback(
    async (categoryId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await softDeleteCategoryRecord(categoryId, current));
    },
    [commitSnapshot]
  );

  const createInboxItem = React.useCallback(
    async (input: InboxItemCreateInput) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await createInboxItemRecord(input, current));
    },
    [commitSnapshot]
  );

  const updateInboxItem = React.useCallback(
    async (itemId: string, text: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await updateInboxItemRecord(itemId, text, current));
    },
    [commitSnapshot]
  );

  const toggleArchiveInboxItem = React.useCallback(
    async (itemId: string, archived: boolean) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await toggleArchiveInboxItemRecord(itemId, archived, current)
      );
    },
    [commitSnapshot]
  );

  const markInboxItemConverted = React.useCallback(
    async (itemId: string, convertedTo: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await markInboxItemConvertedRecord(itemId, convertedTo, current)
      );
    },
    [commitSnapshot]
  );

  const deleteInboxItem = React.useCallback(
    async (itemId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await deleteInboxItemRecord(itemId, current));
    },
    [commitSnapshot]
  );

  const createHabit = React.useCallback(
    async (input: HabitCreateInput) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await createHabitRecord(input, current));
    },
    [commitSnapshot]
  );

  const toggleArchiveHabit = React.useCallback(
    async (habitId: string, archived: boolean) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await toggleArchiveHabitRecord(habitId, archived, current));
    },
    [commitSnapshot]
  );

  const deleteHabit = React.useCallback(
    async (habitId: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(await softDeleteHabitRecord(habitId, current));
    },
    [commitSnapshot]
  );

  const toggleHabitCompletion = React.useCallback(
    async (habitId: string, dateStr: string) => {
      const current = snapshotRef.current;
      if (!current) return;
      commitSnapshot(
        await toggleHabitCompletionRecord(habitId, dateStr, current)
      );
    },
    [commitSnapshot]
  );

  const timezone = snapshot?.profile?.timezone ?? null;
  const todayStr = getTodayDateString(timezone);
  const dailyCapacity = snapshot?.profile?.daily_task_capacity ?? 5;

  const value: ClarityContextValue = {
    loading,
    error,
    storageMode: snapshot?.storageMode ?? "local",
    userEmail: snapshot?.userEmail ?? null,
    userName: snapshot?.userName ?? snapshot?.profile?.full_name ?? null,
    memories: snapshot?.memories ?? [],
    addMemory,
    removeMemory,
    userAvatar:
      snapshot?.userAvatar ?? snapshot?.profile?.avatar_url ?? null,
    profile: snapshot?.profile ?? null,
    categories: snapshot?.categories ?? [],
    goals: snapshot?.goals ?? [],
    goalOrder: snapshot?.goalOrder ?? [],
    setGoalOrder,
    milestones: snapshot?.milestones ?? [],
    tasks: snapshot?.tasks ?? [],
    reschedules: snapshot?.reschedules ?? [],
    inboxItems: snapshot?.inboxItems ?? [],
    habits: snapshot?.habits ?? [],
    habitCompletions: snapshot?.habitCompletions ?? [],
    cardColors,
    setCardColor,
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
    updateMilestone,
    toggleMilestoneComplete,
    reorderMilestone,
    deleteMilestone,
    linkTaskToGoal,
    createCategory,
    deleteCategory,
    createInboxItem,
    updateInboxItem,
    toggleArchiveInboxItem,
    markInboxItemConverted,
    deleteInboxItem,
    createHabit,
    toggleArchiveHabit,
    deleteHabit,
    toggleHabitCompletion,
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
