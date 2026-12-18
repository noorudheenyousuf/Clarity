import { describe, expect, it } from "vitest";
import { CARD_COLORS, getCardColorSpec } from "../card-colors";

describe("card-colors domain", () => {
  it("defines 5 standard theme-appropriate card colors", () => {
    expect(CARD_COLORS.map((c) => c.key)).toEqual([
      "blue",
      "green",
      "orange",
      "purple",
      "rose",
    ]);
  });

  it("defaults to blue when key is missing or unknown", () => {
    expect(getCardColorSpec(undefined).key).toBe("blue");
    expect(getCardColorSpec(null).key).toBe("blue");
  });
});
