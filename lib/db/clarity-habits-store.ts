import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import {
  createUuid,
  nowIso,
  writeLocalSnapshot,
  type ClaritySnapshot,
} from "@/lib/db/clarity-store";
import type { HabitCreateInput } from "@/lib/domain/schemas";
import type { Habit, HabitCompletion } from "@/types";

const LOCAL_USER_ID = "00000000-0000-0000-0000-000000000001";

export async function createHabitRecord(
  input: HabitCreateInput,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to create a habit.");

    const { data, error } = await supabase
      .from("habits")
      .insert({
        user_id: user.id,
        title: input.title,
        recurrence: input.recurrence,
        custom_days: input.custom_days ?? null,
        target_count: input.target_count ?? null,
        target_period: input.target_period ?? null,
        start_date: input.start_date,
        archived: false,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create habit.");
    }

    return { ...current, habits: [data as Habit, ...current.habits] };
  }

  const habit: Habit = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    title: input.title,
    recurrence: input.recurrence,
    custom_days: input.custom_days ?? null,
    target_count: input.target_count ?? null,
    target_period: input.target_period ?? null,
    start_date: input.start_date,
    archived: false,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, habits: [habit, ...current.habits] };
  writeLocalSnapshot(next);
  return next;
}

export async function toggleArchiveHabitRecord(
  habitId: string,
  archived: boolean,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("habits")
      .update({ archived, updated_at: ts })
      .eq("id", habitId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    habits: current.habits.map((h) =>
      h.id === habitId ? { ...h, archived, updated_at: ts } : h
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function softDeleteHabitRecord(
  habitId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("habits")
      .update({ deleted_at: ts, updated_at: ts })
      .eq("id", habitId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    habits: current.habits.map((h) =>
      h.id === habitId ? { ...h, deleted_at: ts, updated_at: ts } : h
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function toggleHabitCompletionRecord(
  habitId: string,
  dateStr: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const existing = current.habitCompletions.find(
    (c) => !c.deleted_at && c.habit_id === habitId && c.date === dateStr
  );
  const supabase = createSupabaseBrowserClient();

  if (existing) {
    if (current.storageMode === "supabase" && supabase) {
      const { error } = await supabase
        .from("habit_completions")
        .delete()
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    }

    const next: ClaritySnapshot = {
      ...current,
      habitCompletions: current.habitCompletions.filter(
        (c) => c.id !== existing.id
      ),
    };
    if (current.storageMode === "local") writeLocalSnapshot(next);
    return next;
  }

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to log a habit.");

    const { data, error } = await supabase
      .from("habit_completions")
      .insert({
        user_id: user.id,
        habit_id: habitId,
        date: dateStr,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to log habit completion.");
    }

    return {
      ...current,
      habitCompletions: [...current.habitCompletions, data as HabitCompletion],
    };
  }

  const completion: HabitCompletion = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    habit_id: habitId,
    date: dateStr,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = {
    ...current,
    habitCompletions: [...current.habitCompletions, completion],
  };
  writeLocalSnapshot(next);
  return next;
}
