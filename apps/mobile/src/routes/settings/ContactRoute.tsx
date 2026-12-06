import type { Photo } from '@hinami/domain'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { contactSampleImages, selectContact } from '../../mock/settings'
import { ContactScreen } from '../../screens/settings/ContactScreen'
import { useSettings } from './store'

/**
 * お問い合わせ in settings. The mock sends nothing: 送る only shows the page after sending, and
 * 画像を添える adds the next sample image instead of opening the OS photo picker.
 */
export default function ContactRoute() {
  const router = useRouter()
  const { settings } = useSettings()
  const [text, setText] = useState('')
  const [images, setImages] = useState<readonly Photo[]>([])
  const [sent, setSent] = useState(false)
  const version = Constants.expoConfig?.version ?? '0.0.0'
  const vm = selectContact(settings, version)
  return (
    <ContactScreen
      vm={vm}
      text={text}
      onChangeText={setText}
      images={images}
      onAddImage={() => {
        const next = contactSampleImages.find((p) => !images.includes(p))
        if (next && images.length < vm.imageLimit) setImages([...images, next])
      }}
      onRemoveImage={(index) => setImages(images.filter((_, i) => i !== index))}
      onSend={() => setSent(true)}
      sent={sent}
      onBack={() => router.back()}
    />
  )
}
