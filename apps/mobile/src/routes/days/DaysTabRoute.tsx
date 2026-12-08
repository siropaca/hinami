import type { Feeling } from '@hinami/domain'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { useFold } from '../../components/PhoneFrame'
import {
  albumIdOfCard,
  selectCalendar,
  selectMap,
  selectPinSheet,
  withSeasonRecords,
} from '../../mock/days'
import { selectDays } from '../../mock/selectors'
import { tasteExclusionId } from '../../mock/settings'
import { useMockStore } from '../../mock/store'
import { DaysScreen, type DaysView } from '../../screens/DaysScreen'
import { CalendarScreen } from '../../screens/days/CalendarScreen'
import { latestPlaceKey, MapScreen } from '../../screens/days/MapScreen'
import { PinSheet } from '../../screens/days/PinSheet'
import type { MapCamera } from '../../screens/days/types'
import type { TopCardVM } from '../../screens/types'
import { dispatchSettings } from '../settings/store'

/**
 * 日々 with its three views. The view (?view=calendar|map) and the month shown on 暦 (?month=)
 * live in the URL, so 暦 returns to the month it was on. A date on 暦 opens its sheet over it. A
 * pin on 地図 opens its sheet; on the iPhone Duo held upright its meals lie under the fold instead
 * (?pin=), the place eaten at last until one is chosen.
 */
export default function DaysTabRoute() {
  const { state, dispatch } = useMockStore()
  const router = useRouter()
  const params = useLocalSearchParams<{
    view?: string
    month?: string
    pin?: string
  }>()
  const folded = useFold()?.axis === 'horizontal'
  const [camera, setCamera] = useState<MapCamera>()
  const s = withSeasonRecords(state)
  // A card put away for good stays as its one line while 日々 is open; once 日々 is left, it is
  // gone, and the next card is there when 日々 is opened again.
  useFocusEffect(
    useCallback(() => () => dispatch({ type: 'settlePutAway' }), [dispatch]),
  )
  const view: DaysView =
    params.view === 'calendar' || params.view === 'map' ? params.view : 'day'
  const onView = (v: DaysView) => {
    // The map opens around the current location every time (history.md "マップ").
    setCamera(undefined)
    router.setParams({ view: v === 'day' ? undefined : v })
  }
  const onSettings = () => router.push('/settings')
  const onOpenMeal = (id: string) =>
    router.push({ pathname: '/meal/[id]', params: { id } })
  const onChooseShop = (mealId: string) => {
    const first = s.meals.find((m) => m.id === mealId)?.itemIds[0]
    if (first)
      router.push({ pathname: '/place', params: { target: `item:${first}` } })
  }
  const onOpenAlbum = (id: string) =>
    router.push({ pathname: '/album/[id]', params: { id } })
  const onOpen = (card: TopCardVM) => {
    // Opening a card is seeing it: like 閉じる, it leaves the top of 日々 and the next one comes.
    dispatch({ type: 'dismiss', cardId: card.id })
    if (card.type === 'best')
      router.push({ pathname: '/kind/[id]', params: { id: card.kindId } })
    if (card.type === 'album') {
      const id = albumIdOfCard(s, card)
      if (id) onOpenAlbum(id)
    }
    if (card.type === 'yearly') {
      const mealId = s.items.find((i) => i.id === card.thumb.itemId)?.mealId
      if (mealId) onOpenMeal(mealId)
    }
    if (card.type === 'lateAchievements') router.push('/achievements')
    if (card.type === 'notice')
      router.push({ pathname: '/settings/news/[id]', params: { id: card.id } })
  }
  const cardHandlers = {
    onFeeling: (itemId: string, feeling: Feeling) => {
      dispatch({ type: 'setFeeling', itemId, feeling })
      setTimeout(
        () => dispatch({ type: 'dismiss', cardId: `feeling-${itemId}` }),
        600,
      )
    },
    onClose: (card: TopCardVM) =>
      dispatch({ type: 'dismiss', cardId: card.id }),
    onNever: (card: TopCardVM) => {
      dispatch({ type: 'putAway', cardId: card.id })
      if (card.type === 'feeling')
        dispatchSettings({ type: 'excludeItem', itemId: card.itemId })
    },
    onUndoNever: (card: TopCardVM) => {
      dispatch({ type: 'undoPutAway', cardId: card.id })
      if (card.type === 'feeling')
        dispatchSettings({
          type: 'restoreTaste',
          id: tasteExclusionId(card.itemId),
        })
    },
    onOpen,
  }

  if (view === 'calendar') {
    return (
      <CalendarScreen
        vm={selectCalendar(s)}
        monthId={params.month}
        onMonth={(month) => router.setParams({ month })}
        onOpenDay={(id) =>
          router.push({ pathname: '/day/[id]', params: { id } })
        }
        onOpenAlbum={onOpenAlbum}
        onView={onView}
        onSettings={onSettings}
      />
    )
  }
  if (view === 'map') {
    const map = selectMap(s)
    const pin = folded ? (params.pin ?? latestPlaceKey(map)) : undefined
    const places = pin
      ? selectPinSheet(s, pin.split(',').filter(Boolean))
      : undefined
    return (
      <MapScreen
        vm={map}
        camera={camera}
        onCamera={setCamera}
        onOpenPlaces={(keys) =>
          folded
            ? router.setParams({ pin: keys.join(',') })
            : router.push({
                pathname: '/pin/[keys]',
                params: { keys: keys.join(',') },
              })
        }
        onView={onView}
        onSettings={onSettings}
        selectedKey={places ? pin : undefined}
        places={
          places ? (
            <PinSheet
              vm={places}
              beside
              onOpenMeal={onOpenMeal}
              onChooseShop={onChooseShop}
              onRecordHere={
                places.recordAt
                  ? () =>
                      router.push({
                        pathname: '/camera',
                        params: { place: places.recordAt },
                      })
                  : undefined
              }
            />
          ) : undefined
        }
      />
    )
  }
  return (
    <DaysScreen
      vm={selectDays(s)}
      view="day"
      onView={onView}
      onSettings={onSettings}
      onOpenMeal={onOpenMeal}
      onChooseShop={onChooseShop}
      {...cardHandlers}
    />
  )
}
