import { describe, expect, it } from "vitest";
import { changeChat, mergeChats, MAX_CHATS, type Chat } from "../chats";

type M = { role: string; text: string };
const say = (text: string) => (m: M[]) => [...m, { role: "user", text }];
const at = (n: number) => `2026-12-30T00:${String(n).padStart(2, "0")}:00Z`;

describe("chats", () => {
  it("keeps the newest 30, latest first", () => {
    let chats: Chat<M>[] = [];
    for (let i = 0; i < MAX_CHATS + 2; i++) {
      chats = changeChat(chats, `c${i}`, say(`q${i}`), at(i));
    }
    expect(chats).toHaveLength(MAX_CHATS);
    expect(chats[0]!.title).toBe(`q${MAX_CHATS + 1}`);
    expect(chats.some((c) => c.id === "c0")).toBe(false);
  });

  it("removes a chat that has no messages left", () => {
    const chats = changeChat<M>([], "a", say("hi"), at(1));
    expect(changeChat(chats, "a", () => [], at(2))).toEqual([]);
  });

  it("merges saved chats with this device's", () => {
    const chat = (id: string, n: number, synced?: boolean): Chat<M> => ({
      id,
      title: id,
      updatedAt: at(n),
      messages: [],
      synced,
    });
    const { chats, upload } = mergeChats(
      [chat("new-here", 3), chat("deleted-elsewhere", 4, true), chat("a", 9)],
      [chat("a", 5), chat("from-phone", 6)]
    );
    expect(chats.map((c) => c.id)).toEqual(["a", "from-phone", "new-here"]);
    expect(upload.map((c) => c.id)).toEqual(["new-here", "a"]);
  });
});
