import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import { DEFAULT_CATEGORIES } from "@/lib/domain/categories";
import type { TaskCreateInput } from "@/lib/domain/schemas";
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

export interface ClaritySnapshot {
  userEmail: string | null;
  userName: string | null;
  userAvatar?: string | null;
  /** Things the assistant was asked to remember. */
  memories?: string[];
  profile: Profile | null;
  categories: Category[];
  goals: Goal[];
  milestones: Milestone[];
  tasks: Task[];
  reschedules: TaskReschedule[];
  inboxItems: InboxItem[];
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  storageMode: "supabase" | "local";
  /** Goal ids, most important first. */
  goalOrder: string[];
}

const LOCAL_STORAGE_KEY = "clarity_local_store_v1";
const LOCAL_USER_ID = "00000000-0000-0000-0000-000000000001";

export function nowIso(): string {
  return new Date().toISOString();
}

export function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function createInitialLocalSnapshot(): ClaritySnapshot {
  const ts = nowIso();
  const browserTz =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
      : "UTC";

  return {
    userEmail: null,
    userName: null,
    storageMode: "local",
    profile: {
      id: createUuid(),
      user_id: LOCAL_USER_ID,
      full_name: null,
      avatar_url: null,
      timezone: browserTz,
      daily_task_capacity: 5,
      google_calendar_connected: false,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
    },
    categories: DEFAULT_CATEGORIES.map((c, idx) => ({
      id: `00000000-0000-4000-8000-00000000010${idx + 1}`,
      user_id: LOCAL_USER_ID,
      name: c.name,
      color: c.color,
      is_default: true,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
    })),
    goals: [],
    milestones: [],
    tasks: [],
    reschedules: [],
    inboxItems: [],
    habits: [],
    habitCompletions: [],
    goalOrder: [],
  };
}

export function readLocalSnapshot(): ClaritySnapshot {
  if (typeof window === "undefined") {
    return createInitialLocalSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialLocalSnapshot();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as ClaritySnapshot;
    return {
      ...createInitialLocalSnapshot(),
      ...parsed,
      storageMode: "local",
    };
  } catch {
    return createInitialLocalSnapshot();
  }
}

export function writeLocalSnapshot(snapshot: ClaritySnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

/** Reads every row, since Supabase caps each response (1000 by default). */
export async function fetchAllRows<T>(
  page: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  size = 1000
): Promise<{ data: T[] }> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + size - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    // A server cap below `size` also returns short pages, so stop on empty.
    if (!data || data.length === 0) return { data: rows };
  }
}

export async function loadClaritySnapshot(): Promise<ClaritySnapshot> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return readLocalSnapshot();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return readLocalSnapshot();
  }

  const [
    profileRes,
    categoriesRes,
    goalsRes,
    milestonesRes,
    tasksRes,
    reschedulesRes,
    inboxRes,
    habitsRes,
    habitCompletionsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("milestones")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("order", { ascending: true }),
    fetchAllRows((from, to) =>
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to)
    ),
    supabase
      .from("task_reschedules")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("at", { ascending: false }),
    supabase
      .from("inbox_items")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("habits")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("habit_completions")
      .select("*")
      .eq("user_id", user.id)
      .is("deleted_at", null),
  ]);

  const userEmail = user.email ?? null;
  const userName =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    null;

  return {
    userEmail,
    userName,
    userAvatar:
      (user.user_metadata?.avatar_url as string | undefined) ??
      (user.user_metadata?.picture as string | undefined) ??
      null,
    storageMode: "supabase",
    goalOrder: (user.user_metadata?.goal_order as string[] | undefined) ?? [],
    memories:
      (user.user_metadata?.assistant_memory as string[] | undefined) ?? [],
    profile: (profileRes.data as Profile | null) ?? null,
    categories: (categoriesRes.data as Category[] | null) ?? [],
    goals: (goalsRes.data as Goal[] | null) ?? [],
    milestones: (milestonesRes.data as Milestone[] | null) ?? [],
    tasks: (tasksRes.data as Task[] | null) ?? [],
    reschedules: (reschedulesRes.data as TaskReschedule[] | null) ?? [],
    inboxItems: (inboxRes.data as InboxItem[] | null) ?? [],
    habits: (habitsRes.data as Habit[] | null) ?? [],
    habitCompletions:
      (habitCompletionsRes.data as HabitCompletion[] | null) ?? [],
  };
}

/** Kept in the account's metadata so it follows the user across devices. */
export async function saveMemoriesRecord(
  memories: string[],
  current: ClaritySnapshot
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase.auth.updateUser({
      data: { assistant_memory: memories },
    });
    if (error) throw new Error(error.message);
    return;
  }
  writeLocalSnapshot({ ...current, memories });
}

export async function saveGoalOrderRecord(
  goalOrder: string[],
  current: ClaritySnapshot
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase.auth.updateUser({
      data: { goal_order: goalOrder },
    });
    if (error) throw new Error(error.message);
    return;
  }
  writeLocalSnapshot({ ...current, goalOrder });
}

export async function createTaskRecord(
  input: TaskCreateInput,
  current: ClaritySnapshot
): Promise<{ task: Task; snapshot: ClaritySnapshot }> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to create a task.");

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        title: input.title,
        description: input.description ?? null,
        scheduled_date: input.scheduled_date ?? null,
        scheduled_time: input.scheduled_time ?? null,
        duration_minutes: input.duration_minutes ?? null,
        priority: input.priority,
        category_id: input.category_id ?? null,
        goal_id: input.goal_id ?? null,
        milestone_id: input.milestone_id ?? null,
        notes: input.notes ?? null,
        status: "pending",
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create task.");
    }

    const task = data as Task;
    return {
      task,
      snapshot: { ...current, tasks: [task, ...current.tasks] },
    };
  }

  const task: Task = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    title: input.title,
    description: input.description ?? null,
    scheduled_date: input.scheduled_date ?? null,
    scheduled_time: input.scheduled_time ?? null,
    duration_minutes: input.duration_minutes ?? null,
    priority: input.priority,
    category_id: input.category_id ?? null,
    status: "pending",
    completed_at: null,
    goal_id: input.goal_id ?? null,
    milestone_id: input.milestone_id ?? null,
    google_event_id: null,
    notes: input.notes ?? null,
    archived_at: null,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, tasks: [task, ...current.tasks] };
  writeLocalSnapshot(next);
  return { task, snapshot: next };
}

export async function updateTaskRecord(
  taskId: string,
  updates: Partial<TaskCreateInput>,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { data, error } = await supabase
      .from("tasks")
      .update({
        ...updates,
        updated_at: ts,
      })
      .eq("id", taskId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update task.");
    }
    const updated = data as Task;
    return {
      ...current,
      tasks: current.tasks.map((t) => (t.id === taskId ? updated : t)),
    };
  }

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.map((t) =>
      t.id === taskId ? { ...t, ...updates, updated_at: ts } : t
    ),
  };
  writeLocalSnapshot(next);
  return next;
}

export async function toggleTaskCompleteRecord(
  task: Task,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const nextStatus = task.status === "completed" ? "pending" : "completed";
  const completedAt = nextStatus === "completed" ? ts : null;

  const supabase = createSupabaseBrowserClient();
  if (current.storageMode === "supabase" && supabase) {
    const { data, error } = await supabase
      .from("tasks")
      .update({
        status: nextStatus,
        completed_at: completedAt,
        updated_at: ts,
      })
      .eq("id", task.id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update task status.");
    }
    const updated = data as Task;
    return {
      ...current,
      tasks: current.tasks.map((t) => (t.id === task.id ? updated : t)),
    };
  }

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.map((t) =>
      t.id === task.id
        ? { ...t, status: nextStatus, completed_at: completedAt, updated_at: ts }
        : t
    ),
  };
  writeLocalSnapshot(next);
  return next;
}

export async function rescheduleTaskRecord(
  task: Task,
  toDate: string,
  toTime: string | null,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to reschedule a task.");

    const { data: updatedTask, error: updateErr } = await supabase
      .from("tasks")
      .update({
        scheduled_date: toDate,
        scheduled_time: toTime,
        updated_at: ts,
      })
      .eq("id", task.id)
      .select()
      .single();

    if (updateErr || !updatedTask) {
      throw new Error(updateErr?.message ?? "Failed to reschedule task.");
    }

    const { data: logRow, error: logErr } = await supabase
      .from("task_reschedules")
      .insert({
        user_id: user.id,
        task_id: task.id,
        from_date: task.scheduled_date,
        to_date: toDate,
        at: ts,
      })
      .select()
      .single();

    if (logErr) {
      throw new Error(logErr.message);
    }

    return {
      ...current,
      tasks: current.tasks.map((t) =>
        t.id === task.id ? (updatedTask as Task) : t
      ),
      reschedules: logRow
        ? [logRow as TaskReschedule, ...current.reschedules]
        : current.reschedules,
    };
  }

  const logEntry: TaskReschedule = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    task_id: task.id,
    from_date: task.scheduled_date,
    to_date: toDate,
    at: ts,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.map((t) =>
      t.id === task.id
        ? { ...t, scheduled_date: toDate, scheduled_time: toTime, updated_at: ts }
        : t
    ),
    reschedules: [logEntry, ...current.reschedules],
  };
  writeLocalSnapshot(next);
  return next;
}

export async function archiveTaskRecord(
  taskId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("tasks")
      .update({ archived_at: ts, updated_at: ts })
      .eq("id", taskId);

    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.map((t) =>
      t.id === taskId ? { ...t, archived_at: ts, updated_at: ts } : t
    ),
  };
  if (current.storageMode === "local") {
    writeLocalSnapshot(next);
  }
  return next;
}

export async function deleteTaskRecord(
  taskId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    tasks: current.tasks.filter((t) => t.id !== taskId),
    reschedules: current.reschedules.filter((r) => r.task_id !== taskId),
  };
  if (current.storageMode === "local") {
    writeLocalSnapshot(next);
  }
  return next;
}
