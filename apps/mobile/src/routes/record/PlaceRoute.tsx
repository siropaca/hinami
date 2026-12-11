import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { largeDetent, SheetFrame, sheetOptions } from '../../components/Sheet'
import {
  areaOfTarget,
  placeChoiceOf,
  selectPlaceSheet,
  unknownShopId,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { overPreviewDetent, PlaceSheet } from '../../screens/record/PlaceSheet'
import { DarkTheme } from '../../screens/record/parts'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { openOsSettings, useTarget } from './nav'

/**
 * 変更 for the record named by ?target=. Over the preview (?target=shot, picked:<photo>) it opens
 * dark at two thirds of the screen and rises to the top when the search field is touched; from
 * 日々, the strip or a meal it opens to the top at once.
 */
export default function PlaceRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  const [query, setQuery] = useState('')
  const [raised, setRaised] = useState(false)
  if (!t) return <NotFound />
  const vm = selectPlaceSheet(state, t.target, editOf(draft, t.key), query)
  const detent = vm.overPreview && !raised ? overPreviewDetent : largeDetent
  const sheet = (
    <SheetFrame detent={detent} onClose={() => router.back()}>
      <PlaceSheet
        vm={vm}
        onQuery={setQuery}
        onSearchFocus={() => setRaised(true)}
        onNoticeAction={openOsSettings}
        onChoose={(rowId) => {
          const id =
            rowId === 'unknown'
              ? unknownShopId(areaOfTarget(state, t.target))
              : rowId
          const place = placeChoiceOf(id)
          if (place) updateEdit(t.key, { place })
          router.back()
        }}
      />
    </SheetFrame>
  )
  return (
    <>
      <Stack.Screen
        options={sheetOptions(
          vm.overPreview ? [overPreviewDetent, largeDetent] : [largeDetent],
        )}
      />
      {vm.overPreview ? <DarkTheme>{sheet}</DarkTheme> : sheet}
    </>
  )
}
