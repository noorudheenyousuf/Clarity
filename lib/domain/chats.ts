/** Saved conversations: newest first, the oldest dropped past the limit. */
export const MAX_CHATS = 30;
export const MAX_MESSAGES = 60;

export interface Chat<M> {
  id: string;
  title: string;
  updatedAt: string;
  messages: M[];
  /** Set once the chat has been saved to the database. */
  synced?: boolean;
}

type Message = { role: string; text: string };

export function chatTitle(messages: Message[]): string {
  const first = messages.find((m) => m.role === "user")?.text.trim() ?? "";
  const line = first.replace(/\s+/g, " ");
  return line.length > 48 ? `${line.slice(0, 48)}…` : line || "New chat";
}

/** Applies a change to one chat, moving it to the top when messages are added. */
export function changeChat<M extends Message>(
  chats: Chat<M>[],
  id: string,
  change: (messages: M[]) => M[],
  now: string
): Chat<M>[] {
  const chat = chats.find((c) => c.id === id);
  const before = chat?.messages ?? [];
  const messages = change(before).slice(-MAX_MESSAGES);
  if (messages.length === 0) return chats.filter((c) => c.id !== id);

  const added = messages.at(-1) !== before.at(-1) || !chat;
  const next = {
    ...chat,
    id,
    title: chatTitle(messages),
    updatedAt: chat && !added ? chat.updatedAt : now,
    messages,
  };
  return [next, ...chats.filter((c) => c.id !== id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_CHATS);
}

/**
 * Combines this device's chats with the saved ones. The database wins, except
 * for chats never uploaded or changed here since; a chat that was saved before
 * and is gone from the database was deleted on another device.
 */
export function mergeChats<M>(local: Chat<M>[], remote: Chat<M>[]) {
  const byId = new Map(remote.map((c) => [c.id, { ...c, synced: true }]));
  const upload: Chat<M>[] = [];
  for (const chat of local) {
    const saved = byId.get(chat.id);
    const newer =
      saved && Date.parse(chat.updatedAt) > Date.parse(saved.updatedAt);
    if (newer || (!saved && !chat.synced)) {
      byId.set(chat.id, { ...chat, synced: Boolean(saved) });
      upload.push(chat);
    }
  }
  const chats = [...byId.values()]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, MAX_CHATS);
  return { chats, upload: upload.filter((u) => chats.some((c) => c.id === u.id)) };
}
