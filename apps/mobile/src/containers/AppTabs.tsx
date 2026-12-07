import { icons } from '@hinami/design'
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
 * The strip inside the OS bottom accessory. The OS renders two copies (regular and inline),
 * so all state lives in the store.
 */
function Accessory() {
  const placement = NativeTabs.BottomAccessory.usePlacement()
  return <StripContainer placement={placement} />
}

/**
 * The OS tab bar (iOS 26 Liquid Glass): 日々 · 好み · 友だち, and 検索 as the separate search tab.
 * いまの食事の帯 sits above it as the bottom accessory and shrinks into it when scrolling down.
 * Both are hidden inside a conversation (useBarsHidden).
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
        <NativeTabs.Trigger.Icon sf={icons.days.sf as SF} />
        <NativeTabs.Trigger.Label>日々</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(taste)">
        <NativeTabs.Trigger.Icon sf={icons.taste.sf as SF} />
        <NativeTabs.Trigger.Label>好み</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(friends)">
        <NativeTabs.Trigger.Icon sf={icons.friends.sf as SF} />
        <NativeTabs.Trigger.Label>友だち</NativeTabs.Trigger.Label>
        {unseen > 0 ? (
          <NativeTabs.Trigger.Badge>{String(unseen)}</NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(search)" role="search">
        <NativeTabs.Trigger.Label>検索</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
