import type { Feeling } from '@hinami/domain'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import {
  albumIdOfCard,
  selectCalendar,
  selectDayList,
  selectMap,
  withSeasonRecords,
} from '../../mock/days'
import { selectDays } from '../../mock/selectors'
import { useMockStore } from '../../mock/store'
import { DaysScreen, type DaysView } from '../../screens/DaysScreen'
import { CalendarScreen } from '../../screens/days/CalendarScreen'
import { DayJumpScreen } from '../../screens/days/DayJumpScreen'
import { MapScreen } from '../../screens/days/MapScreen'
import type { MapCamera } from '../../screens/days/types'
import type { TopCardVM } from '../../screens/types'

/**
 * 日々 with its three views. The view (?view=calendar|map), the day opened from 暦 (?day=) and
 * the month shown on 暦 (?month=) live in the URL, so 暦 returns to the month it was on.
 */
export default function DaysTabRoute() {
  const { state, dispatch } = useMockStore()
  const router = useRouter()
  const params = useLocalSearchParams<{
    view?: string
    day?: string
    month?: string
  }>()
  const [camera, setCamera] = useState<MapCamera>()
  const s = withSeasonRecords(state)
  const view: DaysView =
    params.view === 'calendar' || params.view === 'map' ? params.view : 'day'
  const onView = (v: DaysView) => {
    // The map opens around the current location every time (history.md "マップ").
    setCamera(undefined)
    router.setParams({
      view: v === 'day' ? undefined : v,
      day: undefined,
    })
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
    onOpen,
  }

  if (view === 'calendar') {
    return (
      <CalendarScreen
        vm={selectCalendar(s)}
        monthId={params.month}
        onMonth={(month) => router.setParams({ month })}
        onOpenDay={(day) => router.setParams({ view: undefined, day })}
        onOpenAlbum={onOpenAlbum}
        onView={onView}
        onSettings={onSettings}
      />
    )
  }
  if (view === 'map') {
    return (
      <MapScreen
        vm={selectMap(s)}
        camera={camera}
        onCamera={setCamera}
        onOpenPlaces={(keys) =>
          router.push({
            pathname: '/pin/[keys]',
            params: { keys: keys.join(',') },
          })
        }
        onView={onView}
        onSettings={onSettings}
      />
    )
  }
  if (params.day) {
    return (
      <DayJumpScreen
        vm={selectDayList(s)}
        focusDayId={params.day}
        view="day"
        onView={onView}
        onSettings={onSettings}
        onOpenMeal={onOpenMeal}
        onChooseShop={onChooseShop}
        {...cardHandlers}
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
