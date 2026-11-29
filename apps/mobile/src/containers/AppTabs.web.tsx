import { useRouter, useSegments } from 'expo-router'
import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Glass } from '../components/Glass'
import {
  stripGap,
  stripHeight,
  TabBarStandIn,
  type TabKey,
  tabBarHeight,
} from '../components/TabBarStandIn'
import { friendsBadge } from '../mock/friends'
import { useMockStore } from '../mock/store'
import { useFriendsLocal } from '../routes/friends/store'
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
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const segments = useSegments() as string[]
  const { state } = useMockStore()
  const unseen = friendsBadge(state, useFriendsLocal())
  const group = segments.find((s) =>
    ['(days)', '(taste)', '(friends)', '(search)'].includes(s),
  )
  const active = (group?.slice(1, -1) ?? 'days') as TabKey
  const bottom = Math.max(insets.bottom - 12, 12)
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="(days)" href="/" />
        <TabTrigger name="(taste)" href="/taste" />
        <TabTrigger name="(friends)" href="/friends" />
        <TabTrigger name="(search)" href="/search" />
      </TabList>
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 16, right: 16, bottom }}
      >
        <Glass
          style={{
            height: stripHeight,
            borderRadius: stripHeight / 2,
            marginBottom: stripGap,
            justifyContent: 'center',
          }}
        >
          <StripContainer />
        </Glass>
        <View style={{ height: tabBarHeight }}>
          {active === 'search' ? null : (
            // On the search tab, iOS 26 folds the tabs and the search field takes this slot;
            // the search screen draws that field itself.
            <TabBarStandIn
              active={active}
              friendsBadge={unseen}
              onSelect={(k) => router.navigate(hrefOf[k])}
            />
          )}
        </View>
      </View>
    </Tabs>
  )
}
