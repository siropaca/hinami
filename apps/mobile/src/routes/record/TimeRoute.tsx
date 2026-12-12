import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectTimeSheet, timeOnSheet } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { TimeSheet } from '../../screens/record/TimeSheet'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { useTarget } from './nav'

/** Height of the time sheet: the heading, the wheel and 完了. */
const timeSheetDetent = 0.52

/** 時刻 of a kept item (the confirm card's field), for the record named by ?target=. */
export default function TimeRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  const vm = t
    ? selectTimeSheet(state, t.target, editOf(draft, t.key))
    : undefined
  if (!t || !vm) return <NotFound />
  return (
    <>
      <Stack.Screen options={sheetOptions([timeSheetDetent])} />
      <SheetFrame detent={timeSheetDetent} onClose={() => router.back()}>
        <TimeSheet
          vm={vm}
          onDone={(hour, minute) => {
            updateEdit(t.key, { time: timeOnSheet(vm, hour, minute) })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
