import { quietMotion } from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { useMockStore } from '../../mock/store'
import {
  pendingQueue,
  selectPendingDone,
  selectPendingQuestion,
} from '../../mock/taste'
import { PendingScreen } from '../../screens/taste/PendingScreen'

/** How long the pressed stamp stays before the next item (the ink fills, then a breath). */
const advanceMs = quietMotion.stampInkMs + 420

/** 気持ちがまだの品 (modal): the kind's items of the last 7 days, one after another. */
export default function PendingRoute() {
  const { kind } = useLocalSearchParams<{ kind: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const [queue] = useState(() => pendingQueue(state, kind))
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<Feeling>()
  const [answered, setAnswered] = useState<
    readonly { itemId: string; feeling: Feeling }[]
  >([])
  const [skipped, setSkipped] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const itemId = queue[index]
  const vm = itemId
    ? selectPendingQuestion(state, kind, itemId, chosen)
    : selectPendingDone(state, kind, answered, skipped)
  return (
    <>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <PendingScreen
        vm={vm}
        onClose={() => router.back()}
        onFeeling={(feeling) => {
          if (!itemId || chosen) return
          setChosen(feeling)
          dispatch({ type: 'setFeeling', itemId, feeling })
          setAnswered((a) => [...a, { itemId, feeling }])
          timer.current = setTimeout(() => {
            setChosen(undefined)
            setIndex((i) => i + 1)
          }, advanceMs)
        }}
        onLater={() => {
          setSkipped(true)
          setIndex((i) => i + 1)
        }}
        onCompare={() =>
          router.replace({ pathname: '/compare/[kind]', params: { kind } })
        }
        onDone={() => router.back()}
      />
    </>
  )
}
