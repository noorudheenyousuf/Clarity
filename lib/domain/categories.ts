export interface DefaultCategorySeed {
  name: string;
  color: string;
}

/**
 * Default categories seeded for every new Clarity user.
 */
export const DEFAULT_CATEGORIES: readonly DefaultCategorySeed[] = [
  { name: "Islamic Studies", color: "#174F85" },
  { name: "Teaching", color: "#2878C8" },
  { name: "Technology", color: "#0D9488" },
  { name: "Writing", color: "#6D28D9" },
  { name: "Translation & Editing", color: "#B45309" },
  { name: "Language Learning", color: "#047857" },
  { name: "Academic", color: "#1D4ED8" },
  { name: "Personal Development", color: "#4338CA" },
] as const;
