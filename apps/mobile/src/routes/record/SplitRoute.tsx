import { Stack, useRouter } from 'expo-router'
import { fitDetent, SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectSplitSheet } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { SplitSheet } from '../../screens/record/SplitSheet'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { useTarget } from './nav'

/** 食事の分け直し for the record named by ?target=. */
export default function SplitRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  if (!t) return <NotFound />
  return (
    <>
      <Stack.Screen options={sheetOptions(fitDetent)} />
      <SheetFrame detent={fitDetent} onClose={() => router.back()}>
        <SplitSheet
          vm={selectSplitSheet(state, t.target, editOf(draft, t.key))}
          onChoose={(meal) => {
            updateEdit(t.key, { meal })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
