import { useRouter } from 'expo-router'
import { useState } from 'react'
import { mockRecentSearches, selectSearchPage } from '../../mock/search'
import { useMockStore } from '../../mock/store'
import { SearchScreen } from '../../screens/search/SearchScreen'
import { openMeal } from '../mealNav'

/** How many recent words are kept. */
const recentMax = 6

/**
 * 検索, connected to the mock store and the router. 検索 is a tab like the others, so the field is
 * the page's own, at the top under the large title, on iOS as on web.
 */
export default function SearchRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<readonly string[]>(mockRecentSearches)

  const fill = (q: string) => setQuery(q)
  const remember = () => {
    const q = query.trim()
    if (!q) return
    setRecent((r) => [q, ...r.filter((x) => x !== q)].slice(0, recentMax))
  }

  return (
    <SearchScreen
      vm={selectSearchPage(state, query, recent)}
      query={query}
      autoFocus
      onQuery={setQuery}
      onSubmit={remember}
      onCancel={() => fill('')}
      onBack={() => fill('')}
      onRecent={fill}
      onClearRecent={() => setRecent([])}
      onKindChip={fill}
      onKind={(kindId, sub) => {
        remember()
        router.push({
          pathname: '/kind/[id]',
          params: sub ? { id: kindId, sub } : { id: kindId },
        })
      }}
      onItem={(id) => {
        remember()
        router.push({ pathname: '/item/[id]', params: { id } })
      }}
      onMeal={(id, at) => {
        remember()
        openMeal(router, id, at)
      }}
      onMap={() => {
        remember()
        router.push({ pathname: '/search-map', params: { q: query } })
      }}
    />
  )
}
