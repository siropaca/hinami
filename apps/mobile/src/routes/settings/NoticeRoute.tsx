import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { selectNotice } from '../../mock/settings'
import { NoticeScreen } from '../../screens/settings/NewsScreen'
import { NotFound } from '../NotFound'
import { dispatchSettings } from './store'

/** One notice (from お知らせ, or from a push notification). Opening it marks it read. */
export default function NoticeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  useEffect(() => {
    if (id) dispatchSettings({ type: 'readNotice', id })
  }, [id])
  const vm = id ? selectNotice(id) : undefined
  if (!vm) return <NotFound />
  return <NoticeScreen vm={vm} onBack={() => router.back()} />
}
