/**
 * The reaction stamps a friend's meal can receive (docs/ux/connect.md "反応": one of a few).
 * The set is decided by the design side; the words are the current draft.
 *
 * - Words, never feelings: 大好き / 好き are the owner's own answers and are never shown to
 *   friends, so reactions use other words.
 * - They read the same for a coffee, a bowl of ramen or a glass of wine.
 * - Ink, round seals: shu stays with achievements, the rectangle with feelings.
 */

/** Keys of the reaction stamps. */
export type ReactionStamp = 'yummy' | 'envy' | 'metoo' | 'together'

/** One reaction stamp: its word and how the word breaks inside the round seal. */
export interface ReactionDef {
  readonly key: ReactionStamp
  readonly label: string
  /** Lines inside the seal (one or two). */
  readonly lines: readonly string[]
}

const defs: Readonly<Record<ReactionStamp, ReactionDef>> = {
  yummy: { key: 'yummy', label: 'おいしそう', lines: ['おいし', 'そう'] },
  envy: { key: 'envy', label: 'いいな', lines: ['いいな'] },
  metoo: { key: 'metoo', label: 'わたしも', lines: ['わたし', 'も'] },
  together: { key: 'together', label: '今度一緒に', lines: ['今度', '一緒に'] },
}

/** The reaction stamps, in the order they are offered. */
export const reactionStamps: readonly ReactionDef[] = [
  defs.yummy,
  defs.envy,
  defs.metoo,
  defs.together,
]

/**
 * Finds a reaction stamp.
 * @param key - Stamp key.
 * @returns Its definition.
 */
export function reactionOf(key: ReactionStamp): ReactionDef {
  return defs[key]
}
