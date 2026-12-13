import { describe, expect, it } from "vitest";
import {
  goalCreateSchema,
  inboxItemCreateSchema,
  loginSchema,
  taskCreateSchema,
} from "../schemas";

describe("domain Zod schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "secret123",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      }).success
    ).toBe(false);
  });

  it("validates task creation with optional duration_minutes", () => {
    const valid = taskCreateSchema.safeParse({
      title: "Prepare lecture notes",
      duration_minutes: 45,
      priority: "high",
    });
    expect(valid.success).toBe(true);

    const invalid = taskCreateSchema.safeParse({
      title: "   ",
      duration_minutes: -10,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates goal creation defaults", () => {
    const parsed = goalCreateSchema.parse({ title: "Read 20 books" });
    expect(parsed.priority).toBe("medium");
    expect(parsed.status).toBe("active");
  });

  it("validates inbox quick capture input", () => {
    expect(
      inboxItemCreateSchema.safeParse({ text: "Buy notebook" }).success
    ).toBe(true);
    expect(inboxItemCreateSchema.safeParse({ text: "" }).success).toBe(false);
  });
});
