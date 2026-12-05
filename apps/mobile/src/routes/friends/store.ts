import { useSyncExternalStore } from 'react'
import {
  type FriendsAction,
  type FriendsLocal,
  friendsReducer,
  initialFriendsLocal,
} from '../../mock/friends'
import type { ReactionStamp } from '../../screens/friends/reactions'
import type { FriendMealVM } from '../../screens/friends/types'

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

/** Hears each stamp sent: the meal it went to and the emoji. */
type StampListener = (mealId: string, stamp: ReactionStamp) => void

const stampListeners = new Set<StampListener>()

/**
 * Listens for stamps sent, so the meal can play its burst whether the stamp came from the row
 * or from the sheet over it.
 * @param listener - Called after each stamp is sent.
 * @returns Stop listening.
 */
export function onStampSent(listener: StampListener): () => void {
  stampListeners.add(listener)
  return () => {
    stampListeners.delete(listener)
  }
}

/**
 * Sends a stamp to a friend's meal (from the row under the meal, or from the sheet).
 * @param meal - The friend's meal.
 * @param at - When.
 * @param stamp - The emoji.
 */
export function sendStamp(
  meal: Pick<FriendMealVM, 'id' | 'friendId'>,
  at: string,
  stamp: ReactionStamp,
): void {
  friendsDispatch({
    type: 'send',
    friendId: meal.friendId,
    at,
    stamp,
    ref: { type: 'friendMeal', id: meal.id },
  })
  for (const l of stampListeners) l(meal.id, stamp)
}
