import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import type { SearchBarCommands } from 'react-native-screens'
import { useSearchLeave } from '../../containers/searchLeave'
import { mockRecentSearches, selectSearchPage } from '../../mock/search'
import { useMockStore } from '../../mock/store'
import {
  type SearchFieldMode,
  searchPlaceholder,
} from '../../screens/search/SearchField'
import { SearchScreen } from '../../screens/search/SearchScreen'
import { useTheme } from '../../theme/theme'

/**
 * Where the web mock draws its stand-in field: in the tab bar's slot, as iOS 26 does (the web
 * tab layout leaves that slot empty on the search tab).
 */
const webField: SearchFieldMode = 'tabBar'

/** How many recent words are kept. */
const recentMax = 6

/**
 * 検索, connected to the mock store and the router. On iOS the field is the OS search field of
 * the search tab (UISearchTab, iOS 26.1+): selecting the tab activates it, so the cursor is in
 * the field at once. Elsewhere the screen draws a stand-in. `?q=` fills the field (from ラベルで探す).
 */
export default function SearchRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { colors } = useTheme()
  const params = useLocalSearchParams<{ q?: string }>()
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<readonly string[]>(mockRecentSearches)
  const bar = useRef<SearchBarCommands>(null)
  const native = Platform.OS === 'ios'
  // Web: the folded tab button returns to the tab open before 検索 (the OS does it on iOS).
  const out = useSearchLeave()

  useEffect(() => {
    if (params.q === undefined) return
    setQuery(params.q)
    bar.current?.setText(params.q)
    // Consumed: the same word can be sent again later.
    router.setParams({ q: undefined })
  }, [params.q, router])

  const fill = (q: string) => {
    setQuery(q)
    bar.current?.setText(q)
  }
  const remember = () => {
    const q = query.trim()
    if (!q) return
    setRecent((r) => [q, ...r.filter((x) => x !== q)].slice(0, recentMax))
  }

  return (
    <>
      {native ? (
        <>
          <Stack.Screen
            options={{
              headerTransparent: true,
              headerShadowVisible: false,
              title: '',
            }}
          />
          <Stack.SearchBar
            ref={bar}
            placement="automatic"
            placeholder={searchPlaceholder}
            tintColor={colors.gold}
            hideWhenScrolling={false}
            autoCapitalize="none"
            onChangeText={(e) => setQuery(e.nativeEvent.text)}
            onSearchButtonPress={remember}
            onCancelButtonPress={() => setQuery('')}
          />
        </>
      ) : null}
      <SearchScreen
        vm={selectSearchPage(state, query, recent)}
        query={query}
        field={native ? 'native' : webField}
        autoFocus={!native}
        onQuery={setQuery}
        onSubmit={remember}
        onCancel={() => fill('')}
        onBack={() => {
          fill('')
          bar.current?.blur()
        }}
        onLeave={out?.leave ?? (() => router.navigate('/'))}
        backTab={out?.backTab}
        onRecent={fill}
        onClearRecent={() => setRecent([])}
        onKindChip={fill}
        onLabel={() => router.push('/label-search')}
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
        onMeal={(id) => {
          remember()
          router.push({ pathname: '/meal/[id]', params: { id } })
        }}
        onMap={() => {
          remember()
          router.push({ pathname: '/search-map', params: { q: query } })
        }}
      />
    </>
  )
}
