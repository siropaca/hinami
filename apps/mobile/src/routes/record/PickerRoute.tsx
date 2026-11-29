import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectPicker } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { PickerScreen } from '../../screens/record/PickerScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'

/**
 * The photo picker (a stand-in for the OS one). One photo goes to its confirm card; several go
 * to 確認 (複数枚). Production: PhotoKit with the person's chosen photos (see PickerScreen).
 */
export default function PickerRoute() {
  const router = useRouter()
  const { state } = useMockStore()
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
                pathname: '/confirm/picked',
                params: { photo: first },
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
