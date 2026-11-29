import type { MockState } from '../mock/store'

/** Options for trimming the mock state. */
export interface TrimOptions {
  /** Remove every feeling (and every ranking). */
  readonly noFeelings?: boolean
  /** Remove every unlocked achievement stage. */
  readonly noAchievements?: boolean
}

/**
 * Keeps only some meals, so sparse states (few records) can be drawn in the gallery.
 * @param state - Full mock state.
 * @param mealIds - Meals to keep.
 * @param options - What else to clear.
 * @returns The trimmed state.
 */
export function trimTo(
  state: MockState,
  mealIds: readonly string[],
  options: TrimOptions = {},
): MockState {
  const keep = new Set(mealIds)
  const meals = state.meals.filter((m) => keep.has(m.id))
  const itemIds = new Set(meals.flatMap((m) => m.itemIds))
  const items = state.items
    .filter((i) => itemIds.has(i.id))
    .map((i) => (options.noFeelings ? { ...i, feeling: undefined } : i))
  const rankings = options.noFeelings
    ? {}
    : Object.fromEntries(
        Object.entries(state.rankings).map(([k, tiers]) => [
          k,
          Object.fromEntries(
            Object.entries(tiers).map(([f, t]) => [
              f,
              t
                ? {
                    order: t.order.filter((id) => itemIds.has(id)),
                    pending: t.pending.filter((p) => itemIds.has(p.itemId)),
                  }
                : t,
            ]),
          ),
        ]),
      )
  const achievements = options.noAchievements
    ? state.achievements.map((a) => ({
        ...a,
        count: 0,
        stages: a.stages.map((s) => ({ ...s, unlockedAt: undefined })),
      }))
    : state.achievements
  return { ...state, meals, items, rankings, achievements, dismissed: ['n-1'] }
}
