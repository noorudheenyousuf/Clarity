const RTL_CHAR_REGEX = /[\u0591-\u07FF\u200F\u202B\u202E\uFB1D-\uFDFD\uFE70-\uFEFC]/;
const STRONG_LTR_CHAR_REGEX = /[A-Za-z\u00C0-\u024F\u0D00-\u0D7F]/;

export type TextDirection = "rtl" | "ltr" | "auto";

/**
 * Detects the dominant text direction of a user-provided string.
 * Supports Arabic (RTL), Malayalam (LTR), and Latin (LTR) scripts.
 */
export function detectTextDirection(text: string | null | undefined): "rtl" | "ltr" {
  if (!text) return "ltr";
  const trimmed = text.trim();
  if (!trimmed) return "ltr";

  for (const char of trimmed) {
    if (RTL_CHAR_REGEX.test(char)) {
      return "rtl";
    }
    if (STRONG_LTR_CHAR_REGEX.test(char)) {
      return "ltr";
    }
  }

  return "ltr";
}

/**
 * Returns true if the text starts with or contains an RTL character before any strong LTR character.
 */
export function isRtlText(text: string | null | undefined): boolean {
  return detectTextDirection(text) === "rtl";
}
