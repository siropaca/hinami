/**
 * Ranking inside one feeling tier of one kind (docs/ux/compare.md "ランキング", "順位の決め方").
 *
 * - `order` holds items whose place is decided, best first.
 * - `pending` holds items that were compared part of the way: they belong somewhere in the gaps
 *   lo..hi of `order` (gap g = just before order[g]; gap order.length = after the last).
 * - Items in neither list have not been compared yet and get no number.
 *
 * A rank is the number of items known to be liked more, plus one. A pending item shows the
 * highest rank it can still reach, so it ties with the decided item at that place.
 */

/** An item placed part of the way. */
export interface PendingPlace {
  readonly itemId: string
  readonly lo: number
  readonly hi: number
}

/** The ranking state of one tier. */
export interface TierRanking {
  readonly order: readonly string[]
  readonly pending: readonly PendingPlace[]
}

/** How a rank is shown. */
export type RankState = 'decided' | 'tentative' | 'none'

/** A rank to show next to an item. */
export interface Rank {
  readonly state: RankState
  /** Undefined when the item has not been compared. */
  readonly value?: number
}

/**
 * Computes the rank of an item in a tier.
 * @param tier - The tier's ranking state.
 * @param itemId - The item.
 * @returns Its rank and whether it is decided.
 */
export function rankOf(tier: TierRanking, itemId: string): Rank {
  const index = tier.order.indexOf(itemId)
  if (index >= 0) {
    const betterPending = tier.pending.filter((p) => p.hi <= index).length
    return { state: 'decided', value: index + 1 + betterPending }
  }
  const mine = tier.pending.find((p) => p.itemId === itemId)
  if (mine) {
    const betterPending = tier.pending.filter(
      (p) => p.itemId !== itemId && p.hi <= mine.lo,
    ).length
    return { state: 'tentative', value: mine.lo + 1 + betterPending }
  }
  return { state: 'none' }
}

/**
 * Picks the next item to compare against: the middle of the remaining gaps.
 * @param order - Decided items, best first.
 * @param lo - Lowest gap the new item can go to.
 * @param hi - Highest gap the new item can go to.
 * @param skip - Items that "cannot be compared" with the new one.
 * @returns The opponent's index in order, or undefined when the place is decided or nobody is left.
 */
export function nextOpponentIndex(
  order: readonly string[],
  lo: number,
  hi: number,
  skip: ReadonlySet<string> = new Set(),
): number | undefined {
  if (lo >= hi) return undefined
  const mid = Math.floor((lo + hi) / 2)
  const candidates: number[] = []
  for (let i = lo; i < hi; i++) {
    const id = order[i]
    if (id !== undefined && !skip.has(id)) candidates.push(i)
  }
  if (candidates.length === 0) return undefined
  candidates.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b)
  return candidates[0]
}

/**
 * Applies one answer of the two-choice comparison.
 * @param lo - Current lowest gap.
 * @param hi - Current highest gap.
 * @param opponentIndex - Index of the opponent in order.
 * @param newIsBetter - Whether the new item was chosen.
 * @returns The narrowed range of gaps.
 */
export function narrow(
  lo: number,
  hi: number,
  opponentIndex: number,
  newIsBetter: boolean,
): { lo: number; hi: number } {
  return newIsBetter
    ? { lo, hi: Math.min(hi, opponentIndex) }
    : { lo: Math.max(lo, opponentIndex + 1), hi }
}

/**
 * Inserts a decided item into the order.
 * @param tier - The tier.
 * @param itemId - The item whose place is now decided.
 * @param gap - Its gap.
 * @returns The new tier state.
 */
export function settle(
  tier: TierRanking,
  itemId: string,
  gap: number,
): TierRanking {
  const order = [...tier.order]
  order.splice(gap, 0, itemId)
  const pending = tier.pending
    .filter((p) => p.itemId !== itemId)
    .map((p) => ({
      itemId: p.itemId,
      lo: p.lo > gap ? p.lo + 1 : p.lo,
      hi: p.hi >= gap ? p.hi + 1 : p.hi,
    }))
  return { order, pending }
}
