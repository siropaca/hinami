import { useRouter } from 'expo-router'
import { useState } from 'react'
import { selectAccount, selectDeleteAccount } from '../../mock/settings'
import { useMockStore } from '../../mock/store'
import {
  AccountScreen,
  DeleteAccountScreen,
} from '../../screens/settings/AccountScreen'
import { useSettings } from './store'

/** アカウント in settings. */
export function AccountRoute() {
  const router = useRouter()
  const { settings, dispatch } = useSettings()
  const [confirming, setConfirming] = useState(false)
  return (
    <AccountScreen
      vm={selectAccount(settings)}
      onBack={() => router.back()}
      onSignIn={(provider) => dispatch({ type: 'signIn', provider })}
      onSignOut={() => setConfirming(true)}
      confirmingSignOut={confirming}
      onConfirmSignOut={(yes) => {
        setConfirming(false)
        if (!yes) return
        dispatch({ type: 'signOut' })
        router.dismissAll()
        router.push('/onboarding')
      }}
      onDelete={() => router.push('/settings/account/delete')}
    />
  )
}

/** アカウントを削除. The app deletes on the server, then signs out of Apple or Google. */
export function DeleteAccountRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { settings, dispatch } = useSettings()
  const [confirming, setConfirming] = useState(false)
  return (
    <DeleteAccountScreen
      vm={selectDeleteAccount(state, settings)}
      onBack={() => router.back()}
      onDelete={() => setConfirming(true)}
      confirming={confirming}
      onConfirm={(yes) => {
        setConfirming(false)
        if (!yes) return
        dispatch({ type: 'deleteAccount' })
        router.dismissAll()
        router.push('/onboarding/deleted')
      }}
    />
  )
}
