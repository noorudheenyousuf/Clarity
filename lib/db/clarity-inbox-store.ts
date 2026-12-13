import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import {
  createUuid,
  nowIso,
  writeLocalSnapshot,
  type ClaritySnapshot,
} from "@/lib/db/clarity-store";
import type { InboxItemCreateInput } from "@/lib/domain/schemas";
import type { InboxItem } from "@/types";

const LOCAL_USER_ID = "00000000-0000-0000-0000-000000000001";

export async function createInboxItemRecord(
  input: InboxItemCreateInput,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("You must be signed in to capture an item.");

    const { data, error } = await supabase
      .from("inbox_items")
      .insert({
        user_id: user.id,
        text: input.text,
        type: input.type,
        archived: false,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? "Failed to save inbox item.");
    }

    return {
      ...current,
      inboxItems: [data as InboxItem, ...current.inboxItems],
    };
  }

  const item: InboxItem = {
    id: createUuid(),
    user_id: current.profile?.user_id ?? LOCAL_USER_ID,
    text: input.text,
    type: input.type,
    archived: false,
    converted_to: null,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
  };

  const next = { ...current, inboxItems: [item, ...current.inboxItems] };
  writeLocalSnapshot(next);
  return next;
}

export async function updateInboxItemRecord(
  itemId: string,
  text: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("inbox_items")
      .update({ text, updated_at: ts })
      .eq("id", itemId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    inboxItems: current.inboxItems.map((i) =>
      i.id === itemId ? { ...i, text, updated_at: ts } : i
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function toggleArchiveInboxItemRecord(
  itemId: string,
  archived: boolean,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("inbox_items")
      .update({ archived, updated_at: ts })
      .eq("id", itemId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    inboxItems: current.inboxItems.map((i) =>
      i.id === itemId ? { ...i, archived, updated_at: ts } : i
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function markInboxItemConvertedRecord(
  itemId: string,
  convertedTo: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("inbox_items")
      .update({ converted_to: convertedTo, archived: true, updated_at: ts })
      .eq("id", itemId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    inboxItems: current.inboxItems.map((i) =>
      i.id === itemId
        ? { ...i, converted_to: convertedTo, archived: true, updated_at: ts }
        : i
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}

export async function softDeleteInboxItemRecord(
  itemId: string,
  current: ClaritySnapshot
): Promise<ClaritySnapshot> {
  const ts = nowIso();
  const supabase = createSupabaseBrowserClient();

  if (current.storageMode === "supabase" && supabase) {
    const { error } = await supabase
      .from("inbox_items")
      .update({ deleted_at: ts, updated_at: ts })
      .eq("id", itemId);
    if (error) throw new Error(error.message);
  }

  const next: ClaritySnapshot = {
    ...current,
    inboxItems: current.inboxItems.map((i) =>
      i.id === itemId ? { ...i, deleted_at: ts, updated_at: ts } : i
    ),
  };
  if (current.storageMode === "local") writeLocalSnapshot(next);
  return next;
}
