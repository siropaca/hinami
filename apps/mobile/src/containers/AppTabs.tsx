import {
  NativeTabs,
  type NativeTabsTriggerIconProps,
} from 'expo-router/native-tabs'
import { friendsBadge } from '../mock/friends'
import { useMockStore } from '../mock/store'
import { useFriendsLocal } from '../routes/friends/store'
import { useTheme } from '../theme/theme'
import { useBarsHidden } from './bars'
import { StripContainer } from './StripContainer'

type SF = NativeTabsTriggerIconProps extends infer P
  ? P extends { sf?: infer S }
    ? S
    : never
  : never

/**
 * SF Symbols standing in for the tab marks when the prototype runs on iOS. The tab marks of
 * packages/design icons.ts are custom symbols (honome.tab.*) that only the iOS app carries.
 */
const prototypeTabSymbols: Record<'days' | 'taste' | 'friends' | 'search', SF> =
  {
    days: 'clock',
    taste: 'seal',
    friends: 'person.2',
    search: 'magnifyingglass',
  }

/**
 * The strip inside the OS bottom accessory. The OS renders two copies (regular and inline),
 * so all state lives in the store.
 */
function Accessory() {
  const placement = NativeTabs.BottomAccessory.usePlacement()
  return <StripContainer placement={placement} />
}

/**
 * The OS tab bar (iOS 26 Liquid Glass): 日々 · 好み · 友だち · 検索, as symbols only; the hidden
 * names are what VoiceOver reads. 検索 is a tab like the others (not the separate search tab), its
 * field at the top of its page. いまの食事の帯 sits above the bar as the bottom accessory and
 * shrinks into it when scrolling down. Both are hidden inside a conversation (useBarsHidden).
 */
export default function AppTabs() {
  const { colors } = useTheme()
  const { state } = useMockStore()
  const unseen = friendsBadge(state, useFriendsLocal())
  const hidden = useBarsHidden()
  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      tintColor={colors.gold}
      hidden={hidden}
    >
      <NativeTabs.BottomAccessory>
        <Accessory />
      </NativeTabs.BottomAccessory>
      <NativeTabs.Trigger name="(days)">
        <NativeTabs.Trigger.Icon sf={prototypeTabSymbols.days} />
        <NativeTabs.Trigger.Label hidden>日々</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(taste)">
        <NativeTabs.Trigger.Icon sf={prototypeTabSymbols.taste} />
        <NativeTabs.Trigger.Label hidden>好み</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(friends)">
        <NativeTabs.Trigger.Icon sf={prototypeTabSymbols.friends} />
        <NativeTabs.Trigger.Label hidden>友だち</NativeTabs.Trigger.Label>
        {unseen > 0 ? (
          <NativeTabs.Trigger.Badge>{String(unseen)}</NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(search)">
        <NativeTabs.Trigger.Icon sf={prototypeTabSymbols.search} />
        <NativeTabs.Trigger.Label hidden>検索</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
