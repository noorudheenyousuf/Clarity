import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES } from "../categories";

describe("DEFAULT_CATEGORIES", () => {
  it("contains all 8 required default categories", () => {
    const names = DEFAULT_CATEGORIES.map((c) => c.name);
    expect(names).toEqual([
      "Islamic Studies",
      "Teaching",
      "Technology",
      "Writing",
      "Translation & Editing",
      "Language Learning",
      "Academic",
      "Personal Development",
    ]);
  });

  it("provides valid hex colors for every category", () => {
    for (const category of DEFAULT_CATEGORIES) {
      expect(category.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
