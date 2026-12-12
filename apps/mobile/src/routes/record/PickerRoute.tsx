import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectPicker } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { PickerScreen } from '../../screens/record/PickerScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { startParams } from './RecordFormRoute'

/**
 * The photo picker (a stand-in for the OS one), from 写真を選択 in the strip's ＋ menu, ここで記録
 * (?place=), 品を足す on a recorded meal (?meal=), or 写真を選び直す on the record form (?photos=:
 * the photos on the form start chosen).
 * Any number of photos goes to the record form, where 写真なしで記録 lands too.
 * Production: PhotoKit's picker, reopened with preselectedAssetIdentifiers (see PickerScreen).
 */
export default function PickerRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const params = useLocalSearchParams<{
    place?: string
    meal?: string
    photos?: string
  }>()
  const photos = params.photos
  const [selected, setSelected] = useState<readonly string[]>(() =>
    (photos ?? '').split(',').filter(Boolean),
  )
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <PickerScreen
          vm={selectPicker(state, selected)}
          onClose={() => router.back()}
          onToggle={(key) =>
            setSelected((s) =>
              s.includes(key) ? s.filter((k) => k !== key) : [...s, key],
            )
          }
          onDone={() => {
            if (selected.length === 0) return
            const chosen = selected.join(',')
            router.replace({
              pathname: '/record-form',
              params: { photos: chosen, ...startParams(params) },
            })
          }}
        />
      </CardFrame>
    </>
  )
}
