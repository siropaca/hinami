import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectAlbum, withSeasonRecords } from '../../mock/days'
import { useMockStore } from '../../mock/store'
import { AlbumSpread } from '../../screens/days/AlbumSpread'
import { NotFound } from '../NotFound'

/**
 * 季節と年のアルバム, opened over the tabs (on a screen opened like a book, as a spread). The
 * owner's words and the pages taken out are kept while the album is open (the mock has no storage
 * for them; data.md keeps them as 思い出).
 */
export default function AlbumRoute() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useMockStore()
  const [words, setWords] = useState<Record<string, string>>({})
  const [hidden, setHidden] = useState<string[]>([])
  const vm = selectAlbum(withSeasonRecords(state), id ?? '', { words, hidden })
  return (
    <>
      <Stack.Screen
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      {vm ? (
        <AlbumSpread
          vm={vm}
          onClose={() => router.back()}
          onSaveWords={(pageId, text) =>
            setWords((w) => ({ ...w, [pageId]: text }))
          }
          onHidePage={(pageId) => setHidden((h) => [...h, pageId])}
          onRestorePages={() => setHidden([])}
        />
      ) : (
        <NotFound />
      )}
    </>
  )
}
