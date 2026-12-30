import { describe, expect, it } from "vitest";
import { buildContext, resolveActions } from "../assistant-actions";

const data = {
  tasks: [{ id: "task-1", title: "dictionary", date: "2026-12-30" }],
  goals: [
    { id: "goal-1", title: "Fiqh", topics: [{ id: "top-1", title: "salah" }] },
  ],
  ideas: [{ id: "idea-1", title: "app" }],
  memories: ["likes mornings"],
  done: [],
};

describe("assistant actions", () => {
  const { text, refs } = buildContext(data);
  const said = { today: "2026-12-30", message: "delete it" };

  it("gives every item a short reference", () => {
    expect(text).toContain("t1: dictionary (2026-12-30)");
    expect(text).toContain("  m1: salah");
    expect(text).not.toContain("task-1");
  });

  it("resolves references to real ids", () => {
    const actions = resolveActions(
      [
        { type: "update_task", ref: "t1", date: "none" },
        { type: "complete_topic", ref: "m1" },
        { type: "forget", ref: "p1" },
      ],
      refs,
      (d) => d,
      said
    );
    expect(actions.map((a) => [a.type, a.id])).toEqual([
      ["update_task", "task-1"],
      ["complete_topic", "top-1"],
      ["forget", "likes mornings"],
    ]);
    expect(actions[0]!.date).toBeNull();
  });

  it("drops unknown or mismatched references and empty changes", () => {
    expect(
      resolveActions(
        [
          { type: "delete_task", ref: "t9" },
          { type: "delete_task", ref: "g1" },
          { type: "update_task", ref: "t1" },
          { type: "add_task", title: " " },
        ],
        refs,
        (d) => d,
        said
      )
    ).toEqual([]);
  });

  it("deletes and renames only when the user says so", () => {
    expect(
      resolveActions(
        [
          { type: "delete_task", ref: "t1" },
          { type: "update_task", ref: "t1", title: "other" },
        ],
        refs,
        (d) => d,
        { ...said, message: "അത് മാറ്റൂ" }
      )
    ).toEqual([]);
  });

  it("swaps with something already listed, even if none is named", () => {
    const [swap] = resolveActions(
      [{ type: "swap_task", ref: "t1", with: "x9" }],
      refs,
      (d) => d,
      said
    );
    expect([swap!.id, swap!.withId, swap!.withKind]).toEqual([
      "task-1",
      "top-1",
      "topic",
    ]);
  });

  it("changes the calendar only when it can, and deletes only when asked", () => {
    const { refs, text } = buildContext({
      ...data,
      events: [{ id: "ev-1", title: "Class", when: "2027-01-04 Mon" }],
      canEditEvents: true,
    });
    expect(text).toContain("e1: 2027-01-04 Mon · Class");
    const raw = [
      { type: "add_event" as const, title: "Dars", date: "2027-01-05", time: "08:00" },
      { type: "update_event" as const, ref: "e1", time: "09:30" },
      { type: "delete_event" as const, ref: "e1" },
    ];
    const run = (canEditEvents: boolean, message: string) =>
      resolveActions(raw, refs, (d) => d, { ...said, message, canEditEvents }).map(
        (a) => a.type
      );
    expect(run(true, "move it")).toEqual(["add_event", "update_event"]);
    expect(run(true, "delete it")).toContain("delete_event");
    expect(run(false, "delete it")).toEqual([]);
  });
});
