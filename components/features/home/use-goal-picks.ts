"use client";

import * as React from "react";
import { pickGoalTopics, type GoalPick } from "@/lib/domain/goal-picks";
import { filterTasksByView } from "@/lib/domain/tasks";
import { useClarity } from "@/components/features/clarity-provider";

const STORAGE_KEY = "focus_goal_picks_v1";

interface StoredPicks {
  date: string;
  taskIds: string[];
  seenTopicIds: string[];
}

function readStored(todayStr: string): StoredPicks | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredPicks) : null;
    return parsed?.date === todayStr ? parsed : null;
  } catch {
    return null;
  }
}

function writeStored(value: StoredPicks) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fills an empty day with the next topics of your goals, once per day, so that
 * picks you delete do not come straight back.
 */
export function useGoalPicks() {
  const {
    loading,
    error,
    goals,
    goalOrder,
    milestones,
    tasks,
    todayStr,
    createTask,
    updateTask,
    deleteTask,
  } = useClarity();

  const [stored, setStored] = React.useState<StoredPicks | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const running = React.useRef(false);

  React.useEffect(() => {
    setStored(readStored(todayStr));
  }, [todayStr]);

  const addPicks = React.useCallback(
    async (picks: GoalPick[], previous: StoredPicks | null) => {
      const next: StoredPicks = {
        date: todayStr,
        taskIds: [],
        seenTopicIds: [...(previous?.seenTopicIds ?? [])],
      };
      // Today lists newest first, so create in reverse: the top goal ends on top.
      for (const { goal, topic, existingTask } of [...picks].reverse()) {
        if (existingTask) {
          await updateTask(existingTask.id, { scheduled_date: todayStr });
          next.taskIds.push(existingTask.id);
        } else {
          const created = await createTask({
            title: topic.title,
            scheduled_date: todayStr,
            priority: "medium",
            goal_id: goal.id,
            milestone_id: topic.id,
          });
          next.taskIds.push(created.id);
        }
        next.seenTopicIds.push(topic.id);
      }
      writeStored(next);
      setStored(next);
    },
    [createTask, updateTask, todayStr]
  );

  const run = React.useCallback(async (work: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await work();
    } catch {
      // Nothing was saved yet: allow another attempt on the next visit.
      if (readStored(todayStr)?.taskIds.length === 0) {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      setFailed(true);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [todayStr]);

  React.useEffect(() => {
    if (loading || error || readStored(todayStr)) return;
    if (filterTasksByView(tasks, "today", todayStr).length > 0) return;
    const picks = pickGoalTopics({
      goals,
      goalOrder,
      milestones,
      tasks,
      todayStr,
    });
    if (picks.length === 0) return;
    // Claim the day before writing so a re-render cannot add the picks twice.
    writeStored({ date: todayStr, taskIds: [], seenTopicIds: [] });
    void run(() => addPicks(picks, null));
  }, [loading, error, goals, goalOrder, milestones, tasks, todayStr, addPicks, run]);

  const pickedTasks = tasks.filter(
    (t) =>
      !t.deleted_at &&
      t.scheduled_date === todayStr &&
      stored?.taskIds.includes(t.id)
  );
  const swappable = pickedTasks.filter((t) => t.status === "pending");

  let alternatives: GoalPick[] = [];
  if (swappable.length > 0) {
    const options = {
      goals,
      goalOrder,
      milestones,
      tasks,
      todayStr,
      max: swappable.length,
    };
    alternatives = pickGoalTopics({
      ...options,
      excludeTopicIds: stored?.seenTopicIds,
    });
    // Every topic has been shown once: start the rotation again.
    if (alternatives.length === 0) alternatives = pickGoalTopics(options);
  }

  function swap() {
    void run(async () => {
      const leaving = swappable.slice(-alternatives.length);
      for (const task of leaving) await deleteTask(task.id);
      const kept = pickedTasks.filter((t) => !leaving.includes(t));
      await addPicks(alternatives, stored);
      const latest = readStored(todayStr);
      if (latest) {
        const merged = {
          ...latest,
          taskIds: [...kept.map((t) => t.id), ...latest.taskIds],
        };
        writeStored(merged);
        setStored(merged);
      }
    });
  }

  return {
    pickedCount: pickedTasks.length,
    canSwap: alternatives.length > 0,
    swap,
    busy,
    failed,
  };
}
