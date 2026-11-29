import { useRouter } from 'expo-router'
import { selectNews } from '../../mock/settings'
import { useMockStore } from '../../mock/store'
import { NewsScreen } from '../../screens/settings/NewsScreen'
import { useSettings } from './store'

/** お知らせ in settings. */
export default function NewsRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { settings, dispatch } = useSettings()
  return (
    <NewsScreen
      vm={selectNews(state, settings)}
      onBack={() => router.back()}
      onOpen={(entry) => {
        if (entry.type === 'lateAchievements') {
          router.push('/achievements')
          return
        }
        dispatch({ type: 'readNotice', id: entry.id })
        router.push({
          pathname: '/settings/news/[id]',
          params: { id: entry.id },
        })
      }}
    />
  )
}
