export type CardColorKey = "blue" | "green" | "orange" | "purple" | "rose";

export interface CardColorSpec {
  key: CardColorKey;
  name: string;
  hex: string;
  tintLight: string;
  borderLight: string;
  tintDark: string;
  borderDark: string;
}

/**
 * Standard theme-appropriate card colors matching focus-goals-sheet.html.
 */
export const CARD_COLORS: readonly CardColorSpec[] = [
  {
    key: "blue",
    name: "Blue",
    hex: "#3B6EB0",
    tintLight: "#FFFFFF",
    borderLight: "#E2E8F0",
    tintDark: "#1E293B",
    borderDark: "#334155",
  },
  {
    key: "green",
    name: "Green",
    hex: "#2E9E6B",
    tintLight: "rgba(46, 158, 107, 0.09)",
    borderLight: "rgba(46, 158, 107, 0.35)",
    tintDark: "rgba(46, 158, 107, 0.16)",
    borderDark: "rgba(46, 158, 107, 0.45)",
  },
  {
    key: "orange",
    name: "Orange",
    hex: "#E08A1E",
    tintLight: "rgba(224, 138, 30, 0.09)",
    borderLight: "rgba(224, 138, 30, 0.35)",
    tintDark: "rgba(224, 138, 30, 0.16)",
    borderDark: "rgba(224, 138, 30, 0.45)",
  },
  {
    key: "purple",
    name: "Purple",
    hex: "#7C5CBF",
    tintLight: "rgba(124, 92, 191, 0.09)",
    borderLight: "rgba(124, 92, 191, 0.35)",
    tintDark: "rgba(124, 92, 191, 0.18)",
    borderDark: "rgba(124, 92, 191, 0.45)",
  },
  {
    key: "rose",
    name: "Rose",
    hex: "#C2506B",
    tintLight: "rgba(194, 80, 107, 0.09)",
    borderLight: "rgba(194, 80, 107, 0.35)",
    tintDark: "rgba(194, 80, 107, 0.18)",
    borderDark: "rgba(194, 80, 107, 0.45)",
  },
] as const;

export function getCardColorSpec(key?: CardColorKey | null): CardColorSpec {
  return CARD_COLORS.find((c) => c.key === key) ?? CARD_COLORS[0]!;
}

const STORAGE_KEY = "focus_card_colors_v1";

export function readCardColorsMap(): Record<string, CardColorKey> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CardColorKey>;
  } catch {
    return {};
  }
}

export function writeCardColorForId(id: string, color: CardColorKey): Record<string, CardColorKey> {
  const current = readCardColorsMap();
  const next = { ...current, [id]: color };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
