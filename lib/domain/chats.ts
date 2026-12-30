/** Saved conversations: newest first, the oldest dropped past the limit. */
export const MAX_CHATS = 30;
export const MAX_MESSAGES = 60;

export interface Chat<M> {
  id: string;
  title: string;
  updatedAt: string;
  messages: M[];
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
    id,
    title: chatTitle(messages),
    updatedAt: chat && !added ? chat.updatedAt : now,
    messages,
  };
  return [next, ...chats.filter((c) => c.id !== id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_CHATS);
}
