import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import {
  createUuid,
  nowIso,
  writeLocalSnapshot,
  type ClaritySnapshot,
} from "@/lib/db/clarity-store";
import type {
  CategoryCreateInput,
  GoalCreateInput,
  MilestoneCreateInput,
} from "@/lib/domain/schemas";
import type { Category, Goal, Milestone } from "@/types";

const LOCAL_USER_ID = "00000000-0000-0000-0000-000000000001";

export async function createGoalRecord(
  input: GoalCreateInput,
  current: ClaritySnapshot
): Promise<{ goal: Goal; snapshot: ClaritySnapshot }> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to create a goal.");

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: user.id,
        title: input.title,
        description: input.description ?? null,
        category_id: input.category_id ?? null,
        start_date: input.start_date ?? null,
        target_date: input.target_date ?? null,
        priority: input.priority,
        status: input.status,
        notes: input.notes ?? null,
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Failed to create goal.");
    const goal = data as Goal;
    return { goal, snapshot: { ...current, goals: [goal, ...current.goals] } };
  }

  const goal: Goal = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    title: input.title,
    description: input.description ?? null,
    category_id: input.category_id ?? null,
    start_date: input.start_date ?? null,
    target_date: input.target_date ?? null,
    priority: input.priority,
    status: input.status,
    notes: input.notes ?? null,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, goals: [goal, ...current.goals] };
  writeLocalSnapshot(next);
  return { goal, snapshot: next };
}

export async function updateGoalRecord(
  goalId: string,
  updates: Partial<GoalCreateInput>,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { data, error } = await supabase
      .from("goals")
      .update({ ...updates, updated_at: ts })
      .eq("id", goalId)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Failed to update goal.");
    const updated = data as Goal;
    return {
      ...current,
      goals: current.goals.map((g) => (g.id === goalId ? updated : g)),
    };
  }

  const next: ClaritySnapshot = {
    ...current,
    goals: current.goals.map((g) =>
      g.id === goalId ? { ...g, ...updates, updated_at: ts } : g
    ),
  };
  writeLocalSnapshot(next);
  return next;
}

/**
 * Rule 5: Deleting or archiving a Goal NEVER deletes tasks;
 * it only unlinks them (goal_id = null, milestone_id = null).
 */
export async function archiveOrDeleteGoalRecord(
  goalId: string,
  mode: "archive" | "delete",
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    await supabase
      .from("tasks")
      .update({ goal_id: null, milestone_id: null, updated_at: ts })
      .eq("goal_id", goalId);

    const goalPatch =
      mode === "archive"
        ? { status: "archived", updated_at: ts }
        : { deleted_at: ts, updated_at: ts };

    const { error } = await supabase
      .from("goals")
      .update(goalPatch)
      .eq("id", goalId);

    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    goals: current.goals.map((g) => {
      if (g.id !== goalId) return g;
      return mode === "archive"
        ? { ...g, status: "archived", updated_at: ts }
        : { ...g, deleted_at: ts, updated_at: ts };
    }),
    tasks: current.tasks.map((t) =>
      t.goal_id === goalId
        ? { ...t, goal_id: null, milestone_id: null, updated_at: ts }
        : t
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function createMilestoneRecord(
  input: MilestoneCreateInput,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const existingOrders = current.milestones
    .filter((m) => !m.deleted_at && m.goal_id === input.goal_id)
    .map((m) => m.order);
  const nextOrder =
    existingOrders.length > 0 ? Math.max(...existingOrders) + 1 : 0;

  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to add a milestone.");

    const { data, error } = await supabase
      .from("milestones")
      .insert({
        user_id: user.id,
        goal_id: input.goal_id,
        title: input.title,
        description: input.description ?? null,
        completed: false,
        order: nextOrder,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create milestone.");
    }
    return {
      ...current,
      milestones: [...current.milestones, data as Milestone],
    };
  }

  const milestone: Milestone = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    goal_id: input.goal_id,
    title: input.title,
    description: input.description ?? null,
    completed: false,
    completed_at: null,
    order: nextOrder,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, milestones: [...current.milestones, milestone] };
  writeLocalSnapshot(next);
  return next;
}

export async function updateMilestoneRecord(
  milestoneId: string,
  updates: { title?: string; completed?: boolean; order?: number },
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  // Saving a goal resends every topic: keep the original completion time.
  const previous = current.milestones.find((m) => m.id === milestoneId);
  const completionChanged =
    typeof updates.completed === "boolean" &&
    updates.completed !== previous?.completed;

  const patch: Record<string, unknown> = { ...updates, updated_at: ts };
  if (completionChanged) {
    patch.completed_at = updates.completed ? ts : null;
  }

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("milestones")
      .update(patch)
      .eq("id", milestoneId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    milestones: current.milestones.map((m) =>
      m.id === milestoneId
        ? {
            ...m,
            ...updates,
            completed_at: completionChanged
                ? updates.completed
                  ? ts
                  : null
                : m.completed_at,
            updated_at: ts,
          }
        : m
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function toggleMilestoneCompleteRecord(
  milestone: Milestone,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const completed = !milestone.completed;
  const completedAt = completed ? ts : null;

  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("milestones")
      .update({ completed, completed_at: completedAt, updated_at: ts })
      .eq("id", milestone.id);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    milestones: current.milestones.map((m) =>
      m.id === milestone.id
        ? { ...m, completed, completed_at: completedAt, updated_at: ts }
        : m
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function reorderMilestoneRecord(
  milestoneId: string,
  direction: "up" | "down",
  goalId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const goalMilestones = current.milestones
    .filter((m) => !m.deleted_at && m.goal_id === goalId)
    .sort((a, b) => a.order - b.order);

  const idx = goalMilestones.findIndex((m) => m.id === milestoneId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= goalMilestones.length) {
    return current;
  }

  const currentItem = goalMilestones[idx]!;
  const swapItem = goalMilestones[swapIdx]!;

  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    await Promise.all([
      supabase
        .from("milestones")
        .update({ order: swapItem.order, updated_at: ts })
        .eq("id", currentItem.id),
      supabase
        .from("milestones")
        .update({ order: currentItem.order, updated_at: ts })
        .eq("id", swapItem.id),
    ]);
  }

  const next: ClaritySnapshot = {
    ...current,
    milestones: current.milestones.map((m) => {
      if (m.id === currentItem.id) {
        return { ...m, order: swapItem.order, updated_at: ts };
      }
      if (m.id === swapItem.id) {
        return { ...m, order: currentItem.order, updated_at: ts };
      }
      return m;
    }),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

/**
 * Rule 5: Deleting a Milestone NEVER deletes tasks; it only unlinks milestone_id = null.
 */
export async function softDeleteMilestoneRecord(
  milestoneId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    await supabase
      .from("tasks")
      .update({ milestone_id: null, updated_at: ts })
      .eq("milestone_id", milestoneId);

    const { error } = await supabase
      .from("milestones")
      .update({ deleted_at: ts, updated_at: ts })
      .eq("id", milestoneId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    milestones: current.milestones.map((m) =>
      m.id === milestoneId ? { ...m, deleted_at: ts, updated_at: ts } : m
    ),
    tasks: current.tasks.map((t) =>
      t.milestone_id === milestoneId
        ? { ...t, milestone_id: null, updated_at: ts }
        : t
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function linkTaskToGoalRecord(
  taskId: string,
  goalId: string | null,
  milestoneId: string | null,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("tasks")
      .update({ goal_id: goalId, milestone_id: milestoneId, updated_at: ts })
      .eq("id", taskId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.map((t) =>
      t.id === taskId
        ? { ...t, goal_id: goalId, milestone_id: milestoneId, updated_at: ts }
        : t
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function createCategoryRecord(
  input: CategoryCreateInput,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to add a category.");

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: user.id,
        name: input.name,
        color: input.color,
        is_default: false,
      })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message ?? "Failed to add category.");
    return { ...current, categories: [...current.categories, data as Category] };
  }

  const category: Category = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    name: input.name,
    color: input.color,
    is_default: false,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, categories: [...current.categories, category] };
  writeLocalSnapshot(next);
  return next;
}

export async function softDeleteCategoryRecord(
  categoryId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("categories")
      .update({ deleted_at: ts, updated_at: ts })
      .eq("id", categoryId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    categories: current.categories.filter((c) => c.id !== categoryId),
    tasks: current.tasks.map((t) =>
      t.category_id === categoryId ? { ...t, category_id: null, updated_at: ts } : t
    ),
    goals: current.goals.map((g) =>
      g.category_id === categoryId ? { ...g, category_id: null, updated_at: ts } : g
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}
