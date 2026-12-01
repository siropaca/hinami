import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { useMockStore } from '../../mock/store'
import { selectPrefectureSheet } from '../../mock/taste'
import { PrefectureSheet } from '../../screens/taste/AchievementSheets'

/** 都道府県の 47 の枠, opened from the prefecture frame of しるしの一覧. */
export default function PrefectureSheetRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  return (
    <>
      <Stack.Screen options={sheetOptions([0.7, 1])} />
      <SheetFrame detent={0.7} onClose={() => router.back()}>
        <PrefectureSheet vm={selectPrefectureSheet(state)} />
      </SheetFrame>
    </>
  )
}
