import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectPicker } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { PickerScreen } from '../../screens/record/PickerScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'

/**
 * The photo picker (a stand-in for the OS one), from 写真を選択 in the strip's ＋ menu or ここで
 * 記録 (?place=). One photo goes to the record form, where 写真なしで記録 lands too; several go to
 * 確認 (複数枚).
 * Production: PhotoKit with the person's chosen photos (see PickerScreen).
 */
export default function PickerRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { place } = useLocalSearchParams<{ place?: string }>()
  const [selected, setSelected] = useState<readonly string[]>([])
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
            const [first] = selected
            if (!first) return
            if (selected.length === 1)
              router.replace({
                pathname: '/record-form',
                params: place ? { photo: first, place } : { photo: first },
              })
            else
              router.replace({
                pathname: '/confirm/multi',
                params: { photos: selected.join(',') },
              })
          }}
        />
      </CardFrame>
    </>
  )
}
