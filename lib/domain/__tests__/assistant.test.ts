import { describe, expect, it } from "vitest";
import { assistantRequestSchema, parseReply } from "../assistant";

describe("assistant", () => {
  it("keeps only known actions", () => {
    const out = parseReply(
      JSON.stringify({
        reply: "ചേർക്കട്ടെ?",
        actions: [
          { type: "add_task", title: "Read", date: 5 },
          { type: "drop_database" },
        ],
      })
    );
    expect(out.actions).toEqual([{ type: "add_task", title: "Read" }]);
  });

  it("falls back to plain text", () => {
    expect(parseReply("hello")).toEqual({ reply: "hello", actions: [] });
  });

  it("needs a message or audio", () => {
    const base = { today: "2026-12-30", context: "", history: [] };
    expect(assistantRequestSchema.safeParse(base).success).toBe(false);
    expect(
      assistantRequestSchema.safeParse({ ...base, audio: "AAAA" }).success
    ).toBe(true);
  });
});
