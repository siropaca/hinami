import { useRouter } from 'expo-router'
import { useMockStore } from '../../mock/store'
import { selectAchievementList } from '../../mock/taste'
import { AchievementsScreen } from '../../screens/taste/AchievementsScreen'

/** しるしの一覧, opened from the achievement card on 好み. */
export default function AchievementsRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  return (
    <AchievementsScreen
      vm={selectAchievementList(state)}
      onBack={() => router.back()}
      onOpen={(id, opens) => {
        if (opens === 'prefectures') router.push('/prefectures')
        if (opens === 'tiers')
          router.push({ pathname: '/achievement/[id]', params: { id } })
      }}
    />
  )
}
