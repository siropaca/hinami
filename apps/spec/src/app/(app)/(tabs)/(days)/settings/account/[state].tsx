import { useLocalSearchParams } from 'expo-router'
import {
  AccountScreen,
  isAccountState,
} from '../../../../../../screens/settings/SettingsScreens'

/** アカウント in one of its looks (/settings/account/sign-out, /settings/account/long-email). */
export default function AccountStateRoute() {
  const { state } = useLocalSearchParams<{ state: string }>()
  const look = isAccountState(state) ? state : 'default'
  return <AccountScreen key={look} initial={look} />
}
