import { useRouter } from 'expo-router'
import {
  NameScreen,
  ShareDefaultScreen,
} from '../../screens/settings/FriendSettingsScreens'
import { useSettings } from './store'

/** 名前 in settings. */
export function NameRoute() {
  const router = useRouter()
  const { settings, dispatch } = useSettings()
  return (
    <NameScreen
      name={settings.name ?? ''}
      onChange={(name) => dispatch({ type: 'setName', name })}
      onBack={() => router.back()}
    />
  )
}

/** はじめの見せ方 in settings. */
export function ShareRoute() {
  const router = useRouter()
  const { settings, dispatch } = useSettings()
  return (
    <ShareDefaultScreen
      value={settings.shareDefault}
      onChange={(value) => dispatch({ type: 'setShareDefault', value })}
      onBack={() => router.back()}
    />
  )
}
