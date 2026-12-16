import type { TabKey } from '@honome/copy'
import { useRouter, useSegments } from 'expo-router'
import {
  TabList,
  TabSlot,
  Tabs,
  TabTrigger,
  useTabTrigger,
} from 'expo-router/ui'
import { Bars } from '../../../shell/Bars'

/** The route group of each tab: the name its trigger is registered by. */
const groupOf: Record<TabKey, string> = {
  days: '(days)',
  library: '(library)',
  friends: '(friends)',
  search: '(search)',
}

/** The first page of each tab. */
const hrefOf: Record<TabKey, '/' | '/library' | '/friends' | '/search'> = {
  days: '/',
  library: '/library',
  friends: '/friends',
  search: '/search',
}

/**
 * Which tab the route is in.
 * @param segments - The route's segments.
 * @returns The tab (日々 when none matches).
 */
function activeTabOf(segments: readonly string[]): TabKey {
  const keys = Object.keys(groupOf) as TabKey[]
  return keys.find((k) => segments.includes(groupOf[k])) ?? 'days'
}

/**
 * The open tab's page and the bars over it. Each tab keeps the page it was left on: choosing
 * another tab opens it there, choosing the open tab again goes back to its first page
 * (navigation.md "戻り方").
 */
function TabsBody() {
  const router = useRouter()
  const active = activeTabOf(useSegments())
  const { switchTab } = useTabTrigger({ name: groupOf.days })
  return (
    <>
      <TabSlot style={{ flex: 1 }} />
      <Bars
        active={active}
        onSelect={(k) => {
          if (k === active) router.navigate(hrefOf[k])
          else switchTab(groupOf[k], { resetOnFocus: false })
        }}
      />
    </>
  )
}

/**
 * The four tabs: 日々 · ライブラリ · 友だち · 検索. The bar is drawn by Bars; the router's own list of
 * triggers is kept out of sight.
 */
export default function TabsLayout() {
  return (
    <Tabs style={{ flex: 1 }}>
      <TabsBody />
      <TabList style={{ display: 'none' }}>
        <TabTrigger name="(days)" href="/" />
        <TabTrigger name="(library)" href="/library" />
        <TabTrigger name="(friends)" href="/friends" />
        <TabTrigger name="(search)" href="/search" />
      </TabList>
    </Tabs>
  )
}
