import { useSyncExternalStore } from 'react'
import {
  initialSettings,
  type SettingsAction,
  type SettingsState,
  settingsReducer,
} from '../../mock/settings'

/**
 * The mock's settings, kept beside the mock store so this area needs no provider of its own.
 * The app keeps these on the server with the account (and the consent log, data.md 「同意」).
 */
let current: SettingsState = initialSettings
const listeners = new Set<() => void>()

/**
 * Registers a listener for changes.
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
 * Reads the current settings.
 * @returns Settings.
 */
function snapshot(): SettingsState {
  return current
}

/**
 * Applies a change to the settings and tells the screens.
 * @param action - What changed.
 */
export function dispatchSettings(action: SettingsAction): void {
  current = settingsReducer(current, action)
  for (const l of listeners) l()
}

/**
 * Reads the mock settings and follows their changes.
 * @returns The settings and the dispatcher.
 */
export function useSettings(): {
  readonly settings: SettingsState
  readonly dispatch: (action: SettingsAction) => void
} {
  const settings = useSyncExternalStore(subscribe, snapshot, snapshot)
  return { settings, dispatch: dispatchSettings }
}
