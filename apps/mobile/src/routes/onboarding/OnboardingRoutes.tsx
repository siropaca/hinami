import { useNavigation, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectNotif, selectWelcome } from '../../mock/settings'
import { NotifScreen } from '../../screens/onboarding/NotifScreen'
import { WelcomeScreen } from '../../screens/onboarding/WelcomeScreen'
import { AccountDeletedScreen } from '../../screens/settings/AccountScreen'
import { useSettings } from '../settings/store'

/** The part of a screen's navigation that closeTutorial needs. */
interface TutorialNavigation {
  getParent(): { canGoBack(): boolean; goBack(): void } | undefined
}

/**
 * Leaves the tutorial for 日々: closes the whole full-screen cover the tutorial lives in, or,
 * when the tutorial was the first screen (a first launch), replaces it with 日々.
 * @param navigation - Navigation of a screen inside the tutorial's stack.
 * @param toDays - Opens 日々 in place of the tutorial.
 */
function closeTutorial(
  navigation: TutorialNavigation,
  toDays: () => void,
): void {
  const cover = navigation.getParent()
  if (cover?.canGoBack()) cover.goBack()
  else toDays()
}

/**
 * ようこそ. The app signs in with Apple (expo-apple-authentication, the OS sheet) or with Google
 * (the OS asks first, then the web sheet through expo-auth-session).
 */
export function WelcomeRoute() {
  const router = useRouter()
  const { dispatch } = useSettings()
  const [signingIn, setSigningIn] = useState(false)
  return (
    <WelcomeScreen
      vm={selectWelcome()}
      onApple={() => {
        dispatch({ type: 'signIn', provider: 'apple' })
        router.push('/onboarding/notif')
      }}
      onGoogle={() => setSigningIn(true)}
      signingIn={signingIn}
      onSignInAnswer={(go) => {
        setSigningIn(false)
        if (!go) return
        dispatch({ type: 'signIn', provider: 'google' })
        router.push('/onboarding/notif')
      }}
    />
  )
}

/** 通知のお願い. The app asks with expo-notifications (requestPermissionsAsync). */
export function NotifRoute() {
  const navigation = useNavigation<TutorialNavigation>()
  const router = useRouter()
  const { dispatch } = useSettings()
  const [asking, setAsking] = useState(false)
  return (
    <NotifScreen
      vm={selectNotif(false, false)}
      onReceive={() => setAsking(true)}
      onLater={() => {
        dispatch({ type: 'setPermission', permission: 'notAsked' })
        closeTutorial(navigation, () => router.replace('/'))
      }}
      asking={asking}
      onAnswer={(allow) => {
        setAsking(false)
        dispatch({
          type: 'setPermission',
          permission: allow ? 'granted' : 'denied',
        })
        closeTutorial(navigation, () => router.replace('/'))
      }}
    />
  )
}

/** After the account was deleted: the last page, then ようこそ again. */
export function DeletedRoute() {
  const router = useRouter()
  return <AccountDeletedScreen onDone={() => router.replace('/onboarding')} />
}
