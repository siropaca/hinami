import { useRouter } from 'expo-router'
import {
  type SettingsAction,
  type SettingsState,
  selectBlocked,
  selectHomes,
  selectNotInMemories,
  selectNotInTaste,
} from '../../mock/settings'
import { type MockState, useMockStore } from '../../mock/store'
import { SettingsListScreen } from '../../screens/settings/SettingsListScreen'
import type { SettingsListVM } from '../../screens/settings/types'
import { useSettings } from './store'

/** The lists seen and undone in settings. */
export type SettingsList = 'homes' | 'notInTaste' | 'notInMemories' | 'blocked'

/** How each list is built and undone. */
const lists: Readonly<
  Record<
    SettingsList,
    {
      readonly select: (m: MockState, s: SettingsState) => SettingsListVM
      readonly undo: (id: string) => SettingsAction
    }
  >
> = {
  homes: {
    select: selectHomes,
    undo: (id) => ({ type: 'removeHome', id }),
  },
  notInTaste: {
    select: selectNotInTaste,
    undo: (id) => ({ type: 'restoreTaste', id }),
  },
  notInMemories: {
    select: selectNotInMemories,
    undo: (id) => ({ type: 'restoreMemory', id }),
  },
  blocked: { select: selectBlocked, undo: (id) => ({ type: 'unblock', id }) },
}

/** 覚えた家, 好みに入れない, 思い出に出さない or ブロックした人, connected to the mock. */
export function SettingsListRoute({ list }: { readonly list: SettingsList }) {
  const router = useRouter()
  const { state } = useMockStore()
  const { settings, dispatch } = useSettings()
  const spec = lists[list]
  return (
    <SettingsListScreen
      vm={spec.select(state, settings)}
      onBack={() => router.back()}
      onAction={(id) => dispatch(spec.undo(id))}
      onAdd={() => router.push('/taste-period')}
    />
  )
}
