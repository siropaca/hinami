import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { selectContact } from '../../mock/settings'
import { ContactScreen } from '../../screens/settings/ContactScreen'
import { useSettings } from './store'

/** お問い合わせ in settings. The mock sends nothing: 送る only shows the page after sending. */
export default function ContactRoute() {
  const router = useRouter()
  const { settings } = useSettings()
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const version = Constants.expoConfig?.version ?? '0.0.0'
  return (
    <ContactScreen
      vm={selectContact(settings, version)}
      text={text}
      onChangeText={setText}
      onSend={() => setSent(true)}
      sent={sent}
      onBack={() => router.back()}
    />
  )
}
