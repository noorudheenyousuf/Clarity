"use client";

import { changeEvent } from "@/components/features/assistant/use-calendar-events";
import type { Action } from "@/lib/domain/assistant-actions";
import { addDaysToDateString } from "@/lib/domain/dates";
import { applyGoalOrder } from "@/lib/domain/goal-order";
import { useClarity } from "@/components/features/clarity-provider";

/** Carries out agreed changes through the same functions the screens use. */
export function useRunActions() {
  const clarity = useClarity();

  async function runOne(a: Action) {
    const task = clarity.tasks.find((t) => t.id === a.id);
    const missing = () => new Error("That item no longer exists.");

    switch (a.type) {
      case "add_task":
      case "idea_to_task": {
        const created = await clarity.createTask({
          title: a.title!,
          scheduled_date: a.date ?? null,
          priority: "medium",
        });
        if (a.type === "idea_to_task") {
          await clarity.markInboxItemConverted(a.id!, "task");
        }
        return created;
      }
      case "update_task":
        if (!task) throw missing();
        return clarity.updateTask(task.id, {
          ...(a.title ? { title: a.title } : {}),
          ...(a.date === undefined ? {} : { scheduled_date: a.date }),
          // A time without a day means nothing.
          ...(a.date === null ? { scheduled_time: null } : {}),
        });
      case "swap_task": {
        if (!task) throw missing();
        const today = clarity.todayStr;
        if (a.withKind === "task") {
          await clarity.updateTask(a.withId!, { scheduled_date: today });
        } else {
          const topic = clarity.milestones.find((m) => m.id === a.withId);
          if (!topic) throw missing();
          const existing = clarity.tasks.find(
            (t) => t.milestone_id === topic.id && t.status === "pending"
          );
          if (existing) {
            await clarity.updateTask(existing.id, { scheduled_date: today });
          } else {
            await clarity.createTask({
              title: topic.title,
              scheduled_date: today,
              goal_id: topic.goal_id,
              milestone_id: topic.id,
              priority: "medium",
            });
          }
        }
        const tomorrow = addDaysToDateString(today, 1);
        return clarity.updateTask(task.id, { scheduled_date: tomorrow });
      }
      case "complete_task":
        if (!task) throw missing();
        if (task.status === "completed") return;
        return clarity.toggleTaskComplete(task);
      case "delete_task":
        return clarity.deleteTask(a.id!);
      case "add_goal": {
        const goal = await clarity.createGoal({
          title: a.title!,
          priority: "medium",
          status: "active",
        });
        for (const title of a.topics ?? []) {
          await clarity.createMilestone({ goal_id: goal.id, title });
        }
        return;
      }
      case "add_topic":
        return clarity.createMilestone({ goal_id: a.id!, title: a.title! });
      case "complete_topic": {
        const topic = clarity.milestones.find((m) => m.id === a.id);
        if (!topic) throw missing();
        if (topic.completed) return;
        return clarity.toggleMilestoneComplete(topic);
      }
      case "move_goal_top": {
        const ids = applyGoalOrder(clarity.goals, clarity.goalOrder).map(
          (g) => g.id
        );
        return clarity.setGoalOrder([a.id!, ...ids.filter((i) => i !== a.id)]);
      }
      case "add_idea":
        return clarity.createInboxItem({ text: a.title!, type: "note" });
      case "remember":
        return clarity.addMemory(a.title!);
      case "forget":
        return clarity.removeMemory(a.id!);
      case "add_event":
      case "update_event":
      case "delete_event":
        return changeEvent(a);
    }
  }

  return async (actions: Action[]) => {
    for (const action of actions) await runOne(action);
  };
}
