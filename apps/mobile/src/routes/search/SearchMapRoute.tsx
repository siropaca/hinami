import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { useFold } from '../../components/PhoneFrame'
import { selectMap, selectPinSheet, withSeasonRecords } from '../../mock/days'
import { selectSearchMealIds } from '../../mock/search'
import { useMockStore } from '../../mock/store'
import { latestPlaceKey, MapScreen } from '../../screens/days/MapScreen'
import { PinSheet } from '../../screens/days/PinSheet'
import type { MapCamera } from '../../screens/days/types'
import type { MealFocus } from '../../screens/types'
import { openMeal } from '../mealNav'
import { startRecord } from '../record/nav'

/**
 * 検索の結果の地図 (?q= what was searched): only the results' places, opened from the map button
 * of the results inside the search tab, so the back button returns to them (search.md
 * "結果を地図で見る"). It opens with all of its pins in view. A pin opens その場所の食事 as on
 * 日々's map; on the iPhone Duo held upright the place's meals lie under the fold instead (?pin=).
 */
export default function SearchMapRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const params = useLocalSearchParams<{ q?: string; pin?: string }>()
  const folded = useFold()?.axis === 'horizontal'
  const s = withSeasonRecords(state)
  const q = params.q ?? ''
  const map = selectMap(s, { mealIds: selectSearchMealIds(s, q) })
  const [camera, setCamera] = useState<MapCamera>(map.allCamera)
  const pin = folded ? (params.pin ?? latestPlaceKey(map)) : undefined
  const places = pin
    ? selectPinSheet(s, pin.split(',').filter(Boolean))
    : undefined
  const onOpenMeal = (id: string, at?: MealFocus) => openMeal(router, id, at)
  return (
    <MapScreen
      vm={map}
      camera={camera}
      onCamera={setCamera}
      onBack={() => router.back()}
      title={q}
      onOpenPlaces={(keys) =>
        folded
          ? router.setParams({ pin: keys.join(',') })
          : router.push({
              pathname: '/pin/[keys]',
              params: { keys: keys.join(',') },
            })
      }
      selectedKey={places ? pin : undefined}
      places={
        places ? (
          <PinSheet
            vm={places}
            beside
            onOpenMeal={onOpenMeal}
            onRecordHere={
              places.recordAt
                ? (way) => startRecord(router, way, { place: places.recordAt })
                : undefined
            }
          />
        ) : undefined
      }
    />
  )
}
