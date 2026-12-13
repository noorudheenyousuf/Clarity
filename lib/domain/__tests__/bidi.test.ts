import { describe, expect, it } from "vitest";
import { detectTextDirection, isRtlText } from "../bidi";

describe("detectTextDirection", () => {
  it("detects Arabic text as rtl", () => {
    expect(detectTextDirection("تنظيم المهام اليومية")).toBe("rtl");
    expect(isRtlText("مراجعة القرآن")).toBe(true);
  });

  it("detects English text as ltr", () => {
    expect(detectTextDirection("Finish Phase 1 setup")).toBe("ltr");
    expect(isRtlText("Review goals")).toBe(false);
  });

  it("detects Malayalam text as ltr", () => {
    expect(detectTextDirection("ഇന്ന് ചെയ്യേണ്ട കാര്യങ്ങൾ")).toBe("ltr");
    expect(isRtlText("മലയാളം")).toBe(false);
  });

  it("defaults empty or whitespace strings to ltr", () => {
    expect(detectTextDirection("")).toBe("ltr");
    expect(detectTextDirection("   ")).toBe("ltr");
    expect(detectTextDirection(null)).toBe("ltr");
  });
});
