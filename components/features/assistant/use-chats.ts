"use client";

import * as React from "react";
import { loadChats, saveChats } from "@/lib/db/clarity-chats-store";
import { changeChat, mergeChats, type Chat } from "@/lib/domain/chats";

/** Conversations kept on this device and, when signed in, in the database. */
export function useChats<M extends { role: string; text: string }>(
  account: string | null
) {
  const [state, setState] = React.useState<{
    chats: Chat<M>[];
    currentId: string;
  }>({ chats: [], currentId: "" });
  const key = React.useRef<string | null>(null);
  const chatsRef = React.useRef<Chat<M>[]>([]);
  // One database write at a time, so an older copy never lands last.
  const queue = React.useRef<Promise<unknown>>(Promise.resolve());
  const remote = React.useRef(false);

  const store = React.useCallback((chats: Chat<M>[]) => {
    chatsRef.current = chats;
    try {
      if (key.current) {
        localStorage.setItem(key.current, JSON.stringify(chats));
      }
    } catch {
      // Storage is full or blocked; the chat still works until reload.
    }
    setState((prev) => ({ ...prev, chats }));
  }, []);

  const push = React.useCallback(
    (save: Chat<M>[], drop: string[]) => {
      if (!remote.current) return;
      queue.current = queue.current.then(async () => {
        const done = await saveChats(save, drop).catch(() => false);
        if (!done || save.length === 0) return;
        store(
          chatsRef.current.map((c) =>
            save.some((s) => s.id === c.id) ? { ...c, synced: true } : c
          )
        );
      });
    },
    [store]
  );

  React.useEffect(() => {
    if (!account) return;
    let cancelled = false;
    key.current = `clarity_chats_v2:${account}`;
    remote.current = account !== "local";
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
    chatsRef.current = chats;
    setState({ chats, currentId: chats[0]?.id ?? crypto.randomUUID() });

    if (remote.current) {
      const started = chats[0]?.id;
      void loadChats<M>().then((saved) => {
        if (cancelled || !saved) return;
        const merged = mergeChats(chatsRef.current, saved);
        store(merged.chats);
        push(merged.upload, []);
        // Show the latest chat, unless the user has already picked one.
        setState((prev) => ({
          ...prev,
          currentId:
            !started && merged.chats[0] ? merged.chats[0].id : prev.currentId,
        }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [account, store, push]);

  const update = React.useCallback(
    (chatId: string, change: (messages: M[]) => M[]) => {
      const before = chatsRef.current;
      const chats = changeChat(
        before,
        chatId,
        change,
        new Date().toISOString()
      );
      store(chats);
      push(
        chats.filter((c) => c.id === chatId),
        before.filter((b) => !chats.some((c) => c.id === b.id)).map((c) => c.id)
      );
    },
    [store, push]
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
