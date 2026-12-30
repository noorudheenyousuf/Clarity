import type { Goal } from "@/types";

/** Goals in the user's saved order; goals not placed yet stay on top. */
export function applyGoalOrder(goals: Goal[], order: readonly string[]): Goal[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...goals].sort(
    (a, b) => (rank.get(a.id) ?? -1) - (rank.get(b.id) ?? -1)
  );
}

/**
 * Moves one goal onto another's place within a filtered list, leaving the goals
 * outside that list where they are. Returns the new order of all ids.
 */
export function moveGoal(
  allIds: readonly string[],
  shownIds: readonly string[],
  fromId: string,
  toId: string
): string[] {
  const shown = [...shownIds];
  const from = shown.indexOf(fromId);
  const to = shown.indexOf(toId);
  if (from < 0 || to < 0) return [...allIds];
  shown.splice(to, 0, ...shown.splice(from, 1));

  const inShown = new Set(shownIds);
  let next = 0;
  return allIds.map((id) => (inShown.has(id) ? shown[next++]! : id));
}
