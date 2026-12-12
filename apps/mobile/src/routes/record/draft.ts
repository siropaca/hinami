import type { Meal } from '@hinami/domain'
import { useSyncExternalStore } from 'react'
import { initialShareOf } from '../../mock/friends'
import {
  noPhotoKey,
  noRegrouping,
  type RecordEdit,
  type Regrouping,
} from '../../mock/record'

/**
 * The edits made in the confirm card, the record form, the preview and their sheets, keyed by
 * target (item:<id>, picked:<photo>, noPhoto), and how the photos on the record form were
 * regrouped. The sheets are separate routes, so they share this small store. It stands in for
 * store actions the mock does not have yet (editing an item's kind, place and memo); with those,
 * the confirm card would write to the store directly. The record form's names and regrouping stay
 * here until 保存 or ×, so 写真を選び直す comes back to what was written.
 */
export interface RecordDraft {
  readonly edits: Readonly<Record<string, RecordEdit>>
  readonly regroup: Regrouping
}

let draft: RecordDraft = { edits: {}, regroup: noRegrouping }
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
 * Forgets the edit of one target (an item's card after closing).
 * @param key - Target key.
 */
export function clearEdit(key: string) {
  const { [key]: _gone, ...rest } = draft.edits
  commit({ ...draft, edits: rest })
}

/**
 * Forgets what was written and regrouped on the record form (after 保存 or ×).
 * @param photoKeys - The photos on the page (none for 写真なしで記録).
 */
export function clearRecordForm(photoKeys: readonly string[]) {
  const keys = new Set(
    photoKeys.length > 0 ? photoKeys.map((k) => `picked:${k}`) : [noPhotoKey],
  )
  const edits = Object.fromEntries(
    Object.entries(draft.edits).filter(([k]) => !keys.has(k)),
  )
  const off = (list: readonly string[]) =>
    list.filter((k) => !photoKeys.includes(k))
  const r = draft.regroup
  commit({
    edits,
    regroup: {
      removed: off(r.removed),
      joins: withoutJoins(r.joins, photoKeys),
      cuts: off(r.cuts),
      joined: off(r.joined),
    },
  })
}

/**
 * Changes how the record form's photos are regrouped.
 * @param patch - The lists to replace.
 */
function regroup(patch: Partial<Regrouping>) {
  commit({ ...draft, regroup: { ...draft.regroup, ...patch } })
}

/**
 * A list with a key in it or out of it.
 * @param list - The list.
 * @param key - The key.
 * @param on - Whether it should be in.
 * @returns The list.
 */
function withKey(list: readonly string[], key: string, on: boolean) {
  const rest = list.filter((k) => k !== key)
  return on ? [...rest, key] : rest
}

/**
 * Takes a photo off the record form (外す), or puts it back (戻す).
 * @param photoKey - The photo.
 */
export function toggleRemoved(photoKey: string) {
  const { removed } = draft.regroup
  regroup({ removed: withKey(removed, photoKey, !removed.includes(photoKey)) })
}

/**
 * Joins made from some photos taken off.
 * @param joins - The joins, by photo.
 * @param photoKeys - The photos whose joins go.
 * @returns The joins left.
 */
function withoutJoins(
  joins: Readonly<Record<string, string>>,
  photoKeys: readonly string[],
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    Object.entries(joins).filter(([k]) => !photoKeys.includes(k)),
  )
}

/**
 * Joins an item to another on the page (ほかの品とまとめる): its photo, and the photos under it,
 * stand under the other item's photo.
 * @param photoKey - The item's photo.
 * @param toKey - The photo of the item it joins.
 */
export function joinItem(photoKey: string, toKey: string) {
  regroup({ joins: { ...draft.regroup.joins, [photoKey]: toKey } })
}

/**
 * Makes the photos joined to an item items of their own again (写真を別々の品にする).
 * @param photoKeys - The photos under it.
 */
export function unfold(photoKeys: readonly string[]) {
  regroup({ joins: withoutJoins(draft.regroup.joins, photoKeys) })
}

/**
 * Starts a new meal at a photo (ここから新しい食事にする): undoes a 前の食事とまとめる made there,
 * else cuts the meal.
 * @param photoKey - The photo the new meal starts at.
 */
export function cutMealAt(photoKey: string) {
  const r = draft.regroup
  regroup(
    r.joined.includes(photoKey)
      ? { joined: withKey(r.joined, photoKey, false) }
      : {
          cuts: withKey(r.cuts, photoKey, true),
        },
  )
}

/**
 * Joins a meal to the meal before it (前の食事とまとめる): undoes a cut made there, else joins.
 * @param firstKey - The meal's first photo.
 */
export function joinEarlierMeal(firstKey: string) {
  const r = draft.regroup
  regroup(
    r.cuts.includes(firstKey)
      ? { cuts: withKey(r.cuts, firstKey, false) }
      : { joined: withKey(r.joined, firstKey, true) },
  )
}
