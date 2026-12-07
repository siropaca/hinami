import { useRouter, useSegments } from 'expo-router'
import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui'
import { BottomChrome, type TabKey } from '../components/TabBarStandIn'
import { friendsBadge } from '../mock/friends'
import { useMockStore } from '../mock/store'
import { useFriendsLocal } from '../routes/friends/store'
import { useBarsHidden } from './bars'
import { StripContainer } from './StripContainer'

const hrefOf: Record<TabKey, '/' | '/taste' | '/friends' | '/search'> = {
  days: '/',
  taste: '/taste',
  friends: '/friends',
  search: '/search',
}

/**
 * The tab layout on web: the same four tabs and いまの食事の帯, drawn as stand-ins for the
 * iOS glass so the mock can be tried in a browser.
 */
export default function AppTabs() {
  const router = useRouter()
  const segments = useSegments() as string[]
  const { state } = useMockStore()
  const unseen = friendsBadge(state, useFriendsLocal())
  const group = segments.find((s) =>
    ['(days)', '(taste)', '(friends)', '(search)'].includes(s),
  )
  const active = (group?.slice(1, -1) ?? 'days') as TabKey
  const hidden = useBarsHidden()
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="(days)" href="/" />
        <TabTrigger name="(taste)" href="/taste" />
        <TabTrigger name="(friends)" href="/friends" />
        <TabTrigger name="(search)" href="/search" />
      </TabList>
      {hidden ? null : (
        <BottomChrome
          strip={<StripContainer />}
          tabs={
            // On the search tab, iOS 26 folds the tabs and the search field takes this slot;
            // the search screen draws that field itself.
            active === 'search'
              ? undefined
              : {
                  active,
                  friendsBadge: unseen,
                  onSelect: (k) => router.navigate(hrefOf[k]),
                }
          }
        />
      )}
    </Tabs>
  )
}
