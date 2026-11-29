import { useSyncExternalStore } from 'react'
import {
  type FriendsAction,
  type FriendsLocal,
  friendsReducer,
  initialFriendsLocal,
} from '../../mock/friends'

/*
 * The state of 友だち while the mock runs. It sits beside the shared mock store (which does not
 * hold friends yet) as a tiny external store, so every route of the area, inside and outside
 * the friends tab, reads the same names, messages and reports.
 */

let current: FriendsLocal = initialFriendsLocal
const listeners = new Set<() => void>()

/**
 * Subscribes to changes.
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
 * Reads the current state.
 * @returns The state.
 */
function snapshot(): FriendsLocal {
  return current
}

/**
 * Applies an action and notifies every route of the area.
 * @param action - What happened.
 */
export function friendsDispatch(action: FriendsAction): void {
  current = friendsReducer(current, action)
  for (const l of listeners) l()
}

/**
 * Reads the area's state and re-renders when it changes.
 * @returns The state.
 */
export function useFriendsLocal(): FriendsLocal {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
