import { useRouter, useSegments } from 'expo-router'
import {
  TabList,
  TabSlot,
  Tabs,
  TabTrigger,
  useTabTrigger,
} from 'expo-router/ui'
import { useEffect, useMemo, useState } from 'react'
import {
  BottomChrome,
  type PageTabKey,
  type TabKey,
  tabLook,
} from '../components/TabBarStandIn'
import { friendsBadge } from '../mock/friends'
import { useMockStore } from '../mock/store'
import { useFriendsLocal } from '../routes/friends/store'
import { useBarsHidden } from './bars'
import { StripContainer } from './StripContainer'
import { type SearchLeave, SearchLeaveContext } from './searchLeave'

const hrefOf: Record<TabKey, '/' | '/taste' | '/friends' | '/search'> = {
  days: '/',
  taste: '/taste',
  friends: '/friends',
  search: '/search',
}

/** The route group of each tab, the name its trigger is registered by. */
const groupOf: Record<TabKey, string> = {
  days: '(days)',
  taste: '(taste)',
  friends: '(friends)',
  search: '(search)',
}

/**
 * The tab layout on web: the same four tabs and いまの食事の帯, drawn as stand-ins for the
 * iOS glass so the mock can be tried in a browser.
 */
export default function AppTabs() {
  return (
    <Tabs>
      <TabsBody />
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="(days)" href="/" />
        <TabTrigger name="(taste)" href="/taste" />
        <TabTrigger name="(friends)" href="/friends" />
        <TabTrigger name="(search)" href="/search" />
      </TabList>
    </Tabs>
  )
}

/**
 * The open tab's page and the bars under it. As on iOS, each tab keeps the page it was left on:
 * choosing another tab opens it there, and choosing the open tab again goes back to its first
 * page. The search tab's folded tab button returns to the tab that was open before 検索. Pages
 * opened from 検索 have the tab bar, with 検索 selected.
 */
function TabsBody() {
  const router = useRouter()
  const segments = useSegments() as string[]
  const { state } = useMockStore()
  const unseen = friendsBadge(state, useFriendsLocal())
  const group = segments.find((s) => Object.values(groupOf).includes(s))
  const active = (group?.slice(1, -1) ?? 'days') as TabKey
  // Only the search tab's first page has the field in the tab bar's slot; a page opened from
  // it (a meal, an item, a kind's page) has the tab bar back, with 検索 selected, as iOS 26
  // does (2026-12-10, the maker: 検索から詳細に移るとタブバーがなくなる).
  const searchField = active === 'search' && segments.at(-1) === 'search'
  const hidden = useBarsHidden()
  const { switchTab } = useTabTrigger({ name: groupOf.days })
  const [before, setBefore] = useState<PageTabKey>('days')
  useEffect(() => {
    if (active !== 'search') setBefore(active)
  }, [active])
  const leave = useMemo<SearchLeave>(
    () => ({
      backTab: tabLook(before),
      leave: () => switchTab(groupOf[before], { resetOnFocus: false }),
    }),
    [before, switchTab],
  )
  return (
    <SearchLeaveContext.Provider value={leave}>
      <TabSlot style={{ flex: 1 }} />
      {hidden ? null : (
        <BottomChrome
          strip={<StripContainer />}
          tabs={
            // On the search tab's first page, iOS 26 folds the tabs and the search field takes
            // this slot; the search screen draws that field itself.
            searchField
              ? undefined
              : {
                  active,
                  friendsBadge: unseen,
                  onSelect: (k) => {
                    if (k === active) router.navigate(hrefOf[k])
                    else switchTab(groupOf[k], { resetOnFocus: false })
                  },
                }
          }
        />
      )}
    </SearchLeaveContext.Provider>
  )
}
