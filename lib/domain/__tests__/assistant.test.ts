import { describe, expect, it } from "vitest";
import { assistantRequestSchema, parseReply } from "../assistant";

describe("assistant", () => {
  it("keeps only usable suggested tasks", () => {
    const out = parseReply(
      JSON.stringify({
        reply: "ചേർക്കട്ടെ?",
        tasks: [
          { title: " Read ", date: "2026-12-31" },
          { title: "Call", date: "tomorrow" },
          { title: "" },
        ],
      })
    );
    expect(out.tasks).toEqual([
      { title: "Read", date: "2026-12-31" },
      { title: "Call", date: null },
    ]);
  });

  it("falls back to plain text", () => {
    expect(parseReply("hello")).toEqual({
      reply: "hello",
      heard: null,
      tasks: [],
    });
  });

  it("needs a message or audio", () => {
    const base = { today: "2026-12-30", context: "", history: [] };
    expect(assistantRequestSchema.safeParse(base).success).toBe(false);
    expect(
      assistantRequestSchema.safeParse({ ...base, audio: "AAAA" }).success
    ).toBe(true);
  });
});
