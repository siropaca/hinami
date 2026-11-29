import { useRouter } from 'expo-router'
import { useState } from 'react'
import { selectNotifications } from '../../mock/settings'
import { NotificationsScreen } from '../../screens/settings/NotificationsScreen'
import { useSettings } from './store'

/** 通知 in settings. The app asks with expo-notifications and opens Linking.openSettings(). */
export default function NotificationsRoute() {
  const router = useRouter()
  const { settings, dispatch } = useSettings()
  const [asking, setAsking] = useState(false)
  return (
    <NotificationsScreen
      vm={selectNotifications(settings)}
      onBack={() => router.back()}
      onSwitch={(kind, on) => dispatch({ type: 'setNotify', kind, on })}
      onReceive={() => setAsking(true)}
      onOpenOsSettings={() =>
        dispatch({ type: 'setPermission', permission: 'granted' })
      }
      asking={asking}
      onAnswer={(allow) => {
        setAsking(false)
        dispatch({
          type: 'setPermission',
          permission: allow ? 'granted' : 'denied',
        })
      }}
    />
  )
}
