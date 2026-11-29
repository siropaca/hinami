import { useSyncExternalStore } from 'react'
import type { TasteSort } from '../../screens/taste/types'

/** The order of the shelf on 好み. Production keeps it as a user setting; the mock keeps it here. */
interface TasteOrder {
  readonly sort: TasteSort
  /** Kind ids in the user's own order (自分で並べる). */
  readonly manual: readonly string[]
}

let current: TasteOrder = { sort: 'liked', manual: [] }
const listeners = new Set<() => void>()

/**
 * Subscribes to changes of the shelf order.
 * @param listener - Called after every change.
 * @returns Unsubscribe.
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Reads the shelf order.
 * @returns The current order.
 */
function snapshot(): TasteOrder {
  return current
}

/**
 * Changes the shelf order.
 * @param next - What to change.
 */
export function setTasteOrder(next: Partial<TasteOrder>): void {
  current = { ...current, ...next }
  for (const l of listeners) l()
}

/**
 * The shelf order of 好み, shared by 好み, 並べ替え and 自分で並べる.
 * @returns The current order.
 */
export function useTasteOrder(): TasteOrder {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
