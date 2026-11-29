import type { IconName } from '@hinami/design'
import { useState } from 'react'
import { Animated, Pressable, View } from 'react-native'
import { useTheme } from '../theme/theme'
import { Glass } from './Glass'
import { Icon } from './Icon'
import { useAnimatedTo } from './Motion'
import { Text } from './Text'

/** The four tabs. */
export type TabKey = 'days' | 'taste' | 'friends' | 'search'

const tabs: ReadonlyArray<{
  key: Exclude<TabKey, 'search'>
  label: string
  icon: IconName
}> = [
  { key: 'days', label: '日々', icon: 'days' },
  { key: 'taste', label: '好み', icon: 'taste' },
  { key: 'friends', label: '友だち', icon: 'friends' },
]

/** Height of the tab bar capsule. */
export const tabBarHeight = 62

/** Props of TabBarStandIn. */
export interface TabBarStandInProps {
  readonly active: TabKey
  readonly friendsBadge?: number
  readonly onSelect?: (key: TabKey) => void
}

/**
 * A stand-in for the iOS 26 tab bar on web and in the gallery: a glass capsule with three tabs
 * and the separate round search tab on the right. On iOS the real tab bar is drawn by the OS.
 */
export function TabBarStandIn({
  active,
  friendsBadge = 0,
  onSelect,
}: TabBarStandInProps) {
  const { colors, appearance } = useTheme()
  const pill =
    appearance === 'light'
      ? 'rgba(22, 19, 15, 0.06)'
      : 'rgba(255, 255, 255, 0.08)'
  const [barWidth, setBarWidth] = useState(0)
  const index = tabs.findIndex((t) => t.key === active)
  const position = useAnimatedTo(Math.max(index, 0))
  const tabWidth = Math.max(0, (barWidth - 8) / tabs.length)
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Glass
        accessibilityRole="tablist"
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        style={{
          flex: 1,
          height: tabBarHeight,
          borderRadius: tabBarHeight / 2,
          flexDirection: 'row',
          padding: 4,
        }}
      >
        {index >= 0 && tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 4,
              bottom: 4,
              left: Animated.add(Animated.multiply(position, tabWidth), 4),
              width: tabWidth,
              borderRadius: (tabBarHeight - 8) / 2,
              backgroundColor: pill,
            }}
          />
        ) : null}
        {tabs.map((t) => {
          const on = active === t.key
          return (
            <Pressable
              key={t.key}
              onPress={() => onSelect?.(t.key)}
              accessibilityRole="tab"
              accessibilityLabel={
                friendsBadge > 0 && t.key === 'friends'
                  ? `${t.label}、新しいお知らせ ${friendsBadge}`
                  : t.label
              }
              accessibilityState={{ selected: on }}
              style={{
                flex: 1,
                borderRadius: (tabBarHeight - 8) / 2,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
              }}
            >
              <Icon
                name={t.icon}
                size={24}
                color={on ? 'gold' : 'inkSecondary'}
              />
              <Text
                variant="caption2"
                color={on ? 'gold' : 'inkSecondary'}
                style={{ fontSize: 10.5, lineHeight: 13, fontWeight: '500' }}
                allowFontScaling={false}
              >
                {t.label}
              </Text>
              {t.key === 'friends' && friendsBadge > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: 5,
                    left: '50%',
                    marginLeft: 7,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    paddingHorizontal: 4,
                    backgroundColor: colors.gold,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    variant="caption2"
                    color="onGold"
                    allowFontScaling={false}
                    style={{ fontSize: 10, lineHeight: 12, fontWeight: '600' }}
                  >
                    {String(friendsBadge)}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          )
        })}
      </Glass>
      <Glass
        style={{
          width: tabBarHeight,
          height: tabBarHeight,
          borderRadius: tabBarHeight / 2,
        }}
      >
        <Pressable
          onPress={() => onSelect?.('search')}
          accessibilityRole="tab"
          accessibilityLabel="検索"
          accessibilityState={{ selected: active === 'search' }}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon
            name="search"
            size={24}
            color={active === 'search' ? 'gold' : 'inkSecondary'}
          />
        </Pressable>
      </Glass>
    </View>
  )
}

/** Height of the strip capsule (the OS decides it on iOS). */
export const stripHeight = 54

/** Gap between the strip and the tab bar (on iOS the OS places the accessory). */
export const stripGap = 12

/**
 * Space the content must leave at the bottom so the strip and the tab bar do not cover it.
 * @param bottomInset - Safe area bottom.
 * @returns Points to pad.
 */
export function chromeBottomSpace(bottomInset: number): number {
  return (
    Math.max(bottomInset - 12, 12) + tabBarHeight + stripGap + stripHeight + 16
  )
}
