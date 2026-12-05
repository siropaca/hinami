/**
 * The reaction stamps a friend's meal can receive (docs/ux/connect.md "反応": one of them).
 * Ordinary emoji, as in other social apps, so they are read at a glance (作り手の判断): four are
 * offered first, the rest open under ほかのスタンプ. The set is the current draft.
 *
 * - Never the owner's feeling words: 大好き / 好き are the owner's own answers and are never shown
 *   to friends, so ❤️ is read as ハート, not 好き.
 * - They read the same for a coffee, a bowl of ramen or a glass of wine.
 * - The word of each is for VoiceOver and the lists; on screen the emoji speaks for itself.
 */

/** A reaction stamp: the emoji itself. */
export type ReactionStamp = string

/** One reaction stamp: its emoji and the word VoiceOver reads. */
export interface ReactionDef {
  readonly key: ReactionStamp
  readonly label: string
}

/** Every reaction stamp, the four offered first leading. */
const all: readonly ReactionDef[] = [
  { key: '😋', label: 'おいしそう' },
  { key: '😍', label: 'いいな' },
  { key: '🤤', label: '食べたい' },
  { key: '👍', label: 'いいね' },
  { key: '❤️', label: 'ハート' },
  { key: '👏', label: '拍手' },
  { key: '🙌', label: 'ばんざい' },
  { key: '😂', label: '笑う' },
  { key: '😮', label: 'びっくり' },
  { key: '🥹', label: 'うるうる' },
  { key: '🔥', label: 'すごい' },
  { key: '✨', label: 'きらきら' },
  { key: '💯', label: '満点' },
  { key: '🎉', label: 'お祝い' },
  { key: '🥰', label: 'しあわせ' },
  { key: '👀', label: '気になる' },
  { key: '🙋', label: 'わたしも' },
  { key: '🤝', label: '今度一緒に' },
  { key: '🙏', label: 'ありがとう' },
  { key: '🍽️', label: 'いただきます' },
]

/** How many are offered first, in a row. */
const quick = 4

/** The four offered first. */
export const quickReactions: readonly ReactionDef[] = all.slice(0, quick)

/** The rest, under ほかのスタンプ. */
export const moreReactions: readonly ReactionDef[] = all.slice(quick)

const byKey = new Map(all.map((d) => [d.key, d]))

/**
 * Finds a reaction stamp.
 * @param key - The emoji.
 * @returns Its definition (an unknown emoji reads as itself).
 */
export function reactionOf(key: ReactionStamp): ReactionDef {
  return byKey.get(key) ?? { key, label: key }
}
