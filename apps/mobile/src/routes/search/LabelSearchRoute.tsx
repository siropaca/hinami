import { Stack, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { type LabelRoutePhase, selectLabelSearch } from '../../mock/search'
import { useMockStore } from '../../mock/store'
import { LabelSearchScreen } from '../../screens/search/LabelSearchScreen'

/** The photo the mock viewfinder shows (production: the live camera, expo-camera). */
const viewfinderPhoto = 'sakeBottle'

/** The photo the mock picks when 写真から is pressed (a wine label not recorded yet). */
const libraryPhoto = 'wineLabel'

/** How long the frame takes to find the label, and the words to be read (mock timings). */
const findMs = 1100
const readMs = 1500

/**
 * ラベルで探す, a full-screen cover over the tabs. Aim → the frame finds the label → shutter →
 * the words are read → the records with the same name. Nothing is kept.
 */
export default function LabelSearchRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const [photoKey, setPhotoKey] = useState(viewfinderPhoto)
  const [phase, setPhase] = useState<LabelRoutePhase>('aim')
  const [word, setWord] = useState<string | undefined>()

  useEffect(() => {
    if (phase !== 'aim' && phase !== 'reading') return
    const t = setTimeout(
      () => setPhase(phase === 'aim' ? 'locked' : 'result'),
      phase === 'aim' ? findMs : readMs,
    )
    return () => clearTimeout(t)
  }, [phase])

  const leaveTo = (go: () => void) => {
    router.back()
    go()
  }

  return (
    <>
      <Stack.Screen
        options={{ presentation: 'fullScreenModal', headerShown: false }}
      />
      <StatusBar style="light" />
      <LabelSearchScreen
        vm={selectLabelSearch(state, photoKey, phase, word)}
        onClose={() => router.back()}
        onShutter={() => setPhase('reading')}
        onLibrary={() => {
          setPhotoKey(libraryPhoto)
          setWord(undefined)
          setPhase('reading')
        }}
        onWord={setWord}
        onRetake={() => {
          setPhotoKey(viewfinderPhoto)
          setWord(undefined)
          setPhase('aim')
        }}
        onItem={(id) =>
          leaveTo(() => router.push({ pathname: '/item/[id]', params: { id } }))
        }
        onMeal={(id) =>
          leaveTo(() => router.push({ pathname: '/meal/[id]', params: { id } }))
        }
        onSearch={(q) =>
          leaveTo(() => router.navigate({ pathname: '/search', params: { q } }))
        }
      />
    </>
  )
}
