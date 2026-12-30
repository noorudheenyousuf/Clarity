"use client";

import * as React from "react";
import { changeChat, type Chat } from "@/lib/domain/chats";

/** Conversations saved on this device, per signed-in account. */
export function useChats<M extends { role: string; text: string }>(
  account: string | null
) {
  const [state, setState] = React.useState<{
    chats: Chat<M>[];
    currentId: string;
  }>({ chats: [], currentId: "" });
  const key = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!account) return;
    key.current = `clarity_chats_v2:${account}`;
    let chats: Chat<M>[] = [];
    try {
      chats = JSON.parse(localStorage.getItem(key.current) ?? "[]");
      // Carry over the single conversation of the first version.
      const oldKey = `clarity_assistant_v1:${account}`;
      const old = JSON.parse(localStorage.getItem(oldKey) ?? "[]") as M[];
      if (old.length > 0) {
        chats = changeChat(
          chats,
          crypto.randomUUID(),
          () => old,
          new Date().toISOString()
        );
        localStorage.setItem(key.current, JSON.stringify(chats));
        localStorage.removeItem(oldKey);
      }
    } catch {
      chats = [];
    }
    setState({ chats, currentId: chats[0]?.id ?? crypto.randomUUID() });
  }, [account]);

  const update = React.useCallback(
    (chatId: string, change: (messages: M[]) => M[]) => {
      setState((prev) => {
        const chats = changeChat(
          prev.chats,
          chatId,
          change,
          new Date().toISOString()
        );
        try {
          if (key.current) {
            localStorage.setItem(key.current, JSON.stringify(chats));
          }
        } catch {
          // Storage is full or blocked; the chat still works until reload.
        }
        return { ...prev, chats };
      });
    },
    []
  );

  const open = React.useCallback(
    (currentId: string) => setState((prev) => ({ ...prev, currentId })),
    []
  );

  return {
    chats: state.chats,
    currentId: state.currentId,
    messages:
      state.chats.find((c) => c.id === state.currentId)?.messages ?? ([] as M[]),
    update,
    open,
    startNew: () => open(crypto.randomUUID()),
    remove: (chatId: string) => update(chatId, () => []),
  };
}
