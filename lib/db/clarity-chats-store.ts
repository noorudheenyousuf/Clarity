import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import { MAX_CHATS, type Chat } from "@/lib/domain/chats";

/** Saved chats, or null when they cannot be read right now. */
export async function loadChats<M>(): Promise<Chat<M>[] | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("assistant_chats")
    .select("id, title, updated_at, messages")
    .order("updated_at", { ascending: false })
    .limit(MAX_CHATS);
  if (error) return null;
  return data.map((row) => ({
    id: row.id as string,
    title: row.title as string,
    updatedAt: row.updated_at as string,
    messages: row.messages as M[],
  }));
}

export async function saveChats<M>(
  save: Chat<M>[],
  drop: string[]
): Promise<boolean> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return false;
  if (drop.length > 0) {
    const { error } = await supabase
      .from("assistant_chats")
      .delete()
      .in("id", drop);
    if (error) return false;
  }
  if (save.length === 0) return true;
  // user_id is filled in by the database from the signed-in user.
  const { error } = await supabase.from("assistant_chats").upsert(
    save.map((c) => ({
      id: c.id,
      title: c.title,
      updated_at: c.updatedAt,
      messages: c.messages,
    })),
    { onConflict: "user_id,id" }
  );
  return !error;
}
