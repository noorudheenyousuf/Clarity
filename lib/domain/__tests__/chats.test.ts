import { describe, expect, it } from "vitest";
import { changeChat, MAX_CHATS, type Chat } from "../chats";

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
});
