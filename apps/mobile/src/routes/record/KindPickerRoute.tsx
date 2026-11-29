import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectKindSheet } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { KindSheet } from '../../screens/record/KindSheet'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { useTarget } from './nav'

/** 種類を選ぶ for the record named by ?target=. */
export default function KindPickerRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  const [query, setQuery] = useState('')
  if (!t) return <NotFound />
  return (
    <>
      <Stack.Screen options={sheetOptions([0.75, 1])} />
      <SheetFrame detent={0.75} onClose={() => router.back()}>
        <KindSheet
          onClose={() => router.back()}
          vm={selectKindSheet(state, t.target, editOf(draft, t.key), query)}
          onQuery={setQuery}
          onChoose={(kindId) => {
            updateEdit(t.key, { kindId })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
