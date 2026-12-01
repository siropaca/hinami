import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { useMockStore } from '../../mock/store'
import { selectTierSheet } from '../../mock/taste'
import { TierSheet } from '../../screens/taste/AchievementSheets'
import { NotFound } from '../NotFound'

/** 段ごとの枠, opened from しるしの一覧 or from a stamp of 「このページのしるし」. */
export default function TierSheetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const vm = selectTierSheet(state, id)
  return (
    <>
      <Stack.Screen options={sheetOptions([0.62, 1])} />
      <SheetFrame detent={0.62} onClose={() => router.back()}>
        {vm ? <TierSheet vm={vm} /> : <NotFound />}
      </SheetFrame>
    </>
  )
}
