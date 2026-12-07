import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import {
  fieldSheetDetents,
  largeDetent,
  SheetFrame,
  sheetOptions,
} from '../../components/Sheet'
import { placeChoiceOf, selectPlaceSheet } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { PlaceSheet } from '../../screens/record/PlaceSheet'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { openOsSettings, useTarget } from './nav'

/** 場所を選ぶ for the record named by ?target=. */
export default function PlaceRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  const [query, setQuery] = useState('')
  const [bought, setBought] = useState(false)
  if (!t) return <NotFound />
  const vm = selectPlaceSheet(
    state,
    t.target,
    editOf(draft, t.key),
    query,
    bought,
  )
  return (
    <>
      <Stack.Screen options={sheetOptions(fieldSheetDetents)} />
      <SheetFrame detent={largeDetent} onClose={() => router.back()}>
        <PlaceSheet
          onClose={() => router.back()}
          vm={vm}
          onQuery={setQuery}
          onSearchBought={() => {
            setBought(true)
            setQuery('')
          }}
          onSettings={openOsSettings}
          onChoose={(rowId) => {
            const place = placeChoiceOf(rowId)
            if (place) updateEdit(t.key, { place })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
