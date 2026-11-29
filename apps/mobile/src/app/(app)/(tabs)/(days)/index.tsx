import { useRouter } from 'expo-router'
import { useState } from 'react'
import { selectDays } from '../../../../mock/selectors'
import { useMockStore } from '../../../../mock/store'
import { DaysScreen, type DaysView } from '../../../../screens/DaysScreen'

/** 日々. */
export default function DaysRoute() {
  const { state, dispatch } = useMockStore()
  const router = useRouter()
  const [view, setView] = useState<DaysView>('day')
  return (
    <DaysScreen
      vm={selectDays(state)}
      view={view}
      onView={setView}
      onSettings={() => router.push('/settings')}
      onOpenMeal={(id) =>
        router.push({ pathname: '/meal/[id]', params: { id } })
      }
      onFeeling={(itemId, feeling) => {
        dispatch({ type: 'setFeeling', itemId, feeling })
        setTimeout(
          () => dispatch({ type: 'dismiss', cardId: `feeling-${itemId}` }),
          600,
        )
      }}
      onClose={(card) => dispatch({ type: 'dismiss', cardId: card.id })}
      onOpen={(card) => {
        if (card.type === 'best')
          router.push({ pathname: '/kind/[id]', params: { id: card.kindId } })
      }}
    />
  )
}
