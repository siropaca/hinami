import Constants from 'expo-constants'
import { type Href, useRouter } from 'expo-router'
import { selectSettings } from '../../mock/settings'
import { useMockStore } from '../../mock/store'
import {
  type SettingsLink,
  SettingsScreen,
} from '../../screens/settings/SettingsScreen'
import { useSettings } from './store'

/** Where each row of 設定 goes. Rows that leave the app (mail, web pages) are not built yet. */
const linkHref: Partial<Record<SettingsLink, Href>> = {
  news: '/settings/news',
  notifications: '/settings/notifications',
  homes: '/settings/homes',
  notInTaste: '/settings/not-in-taste',
  notInMemories: '/settings/not-in-memories',
  name: '/settings/name',
  share: '/settings/share',
  blocked: '/settings/blocked',
  account: '/settings/account',
  replayOnboarding: '/onboarding',
}

/** 設定, pushed from the gear on 日々. */
export default function SettingsRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { settings, dispatch } = useSettings()
  const version = Constants.expoConfig?.version ?? '0.0.0'
  return (
    <SettingsScreen
      vm={selectSettings(state, settings, version)}
      mockRows
      onBack={() => router.back()}
      onOpen={(link) => {
        // ご意見を送る, 利用規約 and プライバシーポリシー open mail or the web in the app
        // (how inquiries are received is not decided yet: settings.md 「決めていないこと」).
        if (link === 'replayConsent') {
          // The consent opens after a first shot: forget it, then take one.
          dispatch({ type: 'forgetConsent' })
          router.push('/camera')
          return
        }
        const href = linkHref[link]
        if (href) router.push(href)
      }}
      onSwitch={(key, on) => {
        if (key === 'keepPhotos') dispatch({ type: 'setKeepPhotos', on })
        if (key === 'sendToAI')
          dispatch({ type: 'setConsent', answers: { sendToAI: on } })
        if (key === 'improve')
          dispatch({ type: 'setConsent', answers: { improve: on } })
      }}
    />
  )
}
