import type { Meal } from '@hinami/domain'
import { useSyncExternalStore } from 'react'
import { initialShareOf } from '../../mock/friends'
import type { RecordEdit } from '../../mock/record'

/**
 * The edits made in the confirm card, 写真なしで記録, the preview and their sheets, keyed by target
 * (item:<id>, picked:<photo>, noPhoto). The sheets are separate routes, so they share this
 * small store. It stands in for store actions the mock does not have yet (editing an item's
 * kind, place and memo); with those, the confirm card would write to the store directly.
 */
export interface RecordDraft {
  readonly edits: Readonly<Record<string, RecordEdit>>
  /** Photos taken out of 確認 (複数枚). */
  readonly removed: readonly string[]
}

let draft: RecordDraft = { edits: {}, removed: [] }
const listeners = new Set<() => void>()

/**
 * Subscribes to draft changes.
 * @param listener - Called after each change.
 * @returns Unsubscribe.
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Replaces the draft and tells the screens.
 * @param next - The new draft.
 */
function commit(next: RecordDraft) {
  draft = next
  for (const l of listeners) l()
}

/**
 * Reads the draft (re-renders when it changes).
 * @returns The draft.
 */
export function useRecordDraft(): RecordDraft {
  return useSyncExternalStore(
    subscribe,
    () => draft,
    () => draft,
  )
}

/**
 * The edit of one target.
 * @param d - The draft.
 * @param key - Target key.
 * @returns Its edit (empty when nothing was changed).
 */
export function editOf(d: RecordDraft, key: string): RecordEdit {
  return d.edits[key] ?? {}
}

/**
 * Who sees a kept meal now: the answer changed in this session, else how the mock started. The
 * answer is per meal (connect.md), so every item of the meal carries the same one.
 * @param d - The draft.
 * @param meal - The kept meal.
 * @returns 自分だけ or 友だち.
 */
export function mealShareOf(
  d: RecordDraft,
  meal: Pick<Meal, 'id' | 'itemIds'>,
): 'self' | 'friends' {
  const first = meal.itemIds[0]
  return (
    (first ? editOf(d, `item:${first}`).share : undefined) ??
    initialShareOf(meal.id)
  )
}

/**
 * Changes who sees a kept meal, on every item of it.
 * @param meal - The kept meal.
 * @param share - 自分だけ or 友だち.
 */
export function setMealShare(
  meal: Pick<Meal, 'itemIds'>,
  share: 'self' | 'friends',
) {
  const edits = { ...draft.edits }
  for (const id of meal.itemIds)
    edits[`item:${id}`] = { ...editOf(draft, `item:${id}`), share }
  commit({ ...draft, edits })
}

/**
 * Merges changes into the edit of one target.
 * @param key - Target key.
 * @param patch - Fields to change.
 */
export function updateEdit(key: string, patch: Partial<RecordEdit>) {
  commit({
    ...draft,
    edits: { ...draft.edits, [key]: { ...editOf(draft, key), ...patch } },
  })
}

/**
 * Forgets the edit of one target (写真なしで記録 after saving, a picked photo after closing).
 * @param key - Target key.
 */
export function clearEdit(key: string) {
  const { [key]: _gone, ...rest } = draft.edits
  commit({ ...draft, edits: rest })
}

/**
 * Takes a photo out of 確認 (複数枚), or puts it back.
 * @param photoKey - The photo.
 */
export function toggleRemoved(photoKey: string) {
  commit({
    ...draft,
    removed: draft.removed.includes(photoKey)
      ? draft.removed.filter((k) => k !== photoKey)
      : [...draft.removed, photoKey],
  })
}
