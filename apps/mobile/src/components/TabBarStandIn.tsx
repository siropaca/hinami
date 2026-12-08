import { bottomEdgeMin, type IconName } from '@hinami/design'
import { type ReactNode, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { useTheme } from '../theme/theme'
import { Glass } from './Glass'
import { Icon } from './Icon'
import { useAnimatedTo } from './Motion'
import { type SideBand, type Span, useSideBand } from './PhoneFrame'
import { Text } from './Text'
import { CountBadge } from './Unread'
import { compactMaxWidth } from './widePage'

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

/** A tab that holds pages (all but 検索). */
export type PageTabKey = Exclude<TabKey, 'search'>

/**
 * How a tab is drawn in the tab bar: its name and symbol (the search tab's folded tab button
 * shows the tab it returns to so).
 * @param key - The tab.
 * @returns Its name and symbol.
 */
export function tabLook(key: PageTabKey): {
  readonly label: string
  readonly icon: IconName
} {
  const t = tabs.find((x) => x.key === key)
  return t ? { label: t.label, icon: t.icon } : { label: '日々', icon: 'days' }
}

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
  const { appearance } = useTheme()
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
                <CountBadge
                  count={friendsBadge}
                  size="small"
                  style={{
                    position: 'absolute',
                    top: 5,
                    left: '50%',
                    marginLeft: 7,
                  }}
                />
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
 * With the bars in the side band (iPhone Duo), the OS draws the strip this far in from each side
 * of the content area, centered in it (measured on the simulator, iOS 27.2): 290pt wide on the
 * closed outer screen (382 − 92), about 775pt on the open book, across both pages and the fold.
 */
const sideStripInset = 46

/** Height of the strip with the bars in the side band (measured, iOS 27.2). */
export const sideStripHeight = 47

/**
 * With the bars in the side band, the strip and the upright tab bar end this far above the
 * bottom edge, level with each other (measured, iOS 27.2).
 */
const sideBarsBottom = 25

/**
 * On a page wider than any iPhone with the bars at the bottom (the iPhone Duo's inner screen
 * held upright), the tab bar is a capsule of about this width in the middle, and the strip above
 * it is as wide (measured, iOS 27.2).
 */
export const wideBarWidth = 400

/** Width of the tab bar capsule standing upright in the side band. */
const sideTabBarWidth = 50

/** Height of one tab in the upright tab bar. */
const sideTabHeight = 52

/**
 * How far above the bottom edge the bars end: the iOS 26 tab bar sits 12pt into the safe area,
 * and never closer to the edge than bottomEdgeMin (phones with a home button have none). With
 * the bars in the side band, they end where the OS puts them there.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there.
 * @returns Points from the bottom edge.
 */
export function chromeBottom(bottomInset: number, band?: SideBand): number {
  return band ? sideBarsBottom : Math.max(bottomInset - 12, bottomEdgeMin)
}

/**
 * Height of the strip capsule as the OS draws it here.
 * @param band - The side band, if the bars are there.
 * @returns Points.
 */
export function stripHeightIn(band?: SideBand): number {
  return band ? sideStripHeight : stripHeight
}

/**
 * The stretch of the page the tab bar and the strip take with the bars at the bottom: across the
 * page, or, on a page wider than any iPhone, a capsule of wideBarWidth in the middle.
 * @param pageWidth - Width of the page.
 * @returns The span.
 */
export function bottomBarSpan(pageWidth: number): Span {
  const width =
    pageWidth > compactMaxWidth
      ? Math.min(wideBarWidth, pageWidth - 32)
      : pageWidth - 32
  return { left: (pageWidth - width) / 2, width }
}

/** Where the strip sits in the page. */
export interface StripFrame {
  readonly left: number
  readonly width: number
  /** From the bottom edge to the strip's bottom. */
  readonly bottom: number
}

/**
 * Where the strip sits: over the tab bar (see bottomBarSpan), or, with the bars in the side band,
 * at the bottom of the content area in the middle, sideStripInset in from each side. On the open
 * book that is across both pages and the fold, as the OS draws it.
 * @param pageWidth - Width of the page.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there.
 * @returns The strip's frame.
 */
export function stripFrame(
  pageWidth: number,
  bottomInset: number,
  band?: SideBand,
): StripFrame {
  const bottom = chromeBottom(bottomInset, band)
  if (band) {
    const { content } = band
    return {
      left: content.left + sideStripInset,
      width: content.width - sideStripInset * 2,
      bottom,
    }
  }
  const span = bottomBarSpan(pageWidth)
  return { ...span, bottom: bottom + tabBarHeight + stripGap }
}

/**
 * Space the content must leave at the bottom so the strip and the tab bar do not cover it.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there (then only the strip is at the bottom).
 * @returns Points to pad.
 */
export function chromeBottomSpace(
  bottomInset: number,
  band?: SideBand,
): number {
  const bottom = chromeBottom(bottomInset, band)
  if (band) return bottom + sideStripHeight + 16
  return bottom + tabBarHeight + stripGap + stripHeight + 16
}

/**
 * Space the content must leave at the bottom on this screen (reads the safe area and the band).
 * @returns Points to pad.
 */
export function useChromeBottomSpace(): number {
  const insets = useSafeAreaInsets()
  return chromeBottomSpace(insets.bottom, useSideBand())
}

/**
 * The tab bar standing upright at the bottom of the side band (iPhone Duo, closed): the four
 * tabs as symbols only, search included, as the OS draws it there.
 * @returns Upright tab bar.
 */
export function SideTabBarStandIn({
  active,
  friendsBadge = 0,
  onSelect,
}: TabBarStandInProps) {
  const { appearance } = useTheme()
  const pill =
    appearance === 'light'
      ? 'rgba(22, 19, 15, 0.06)'
      : 'rgba(255, 255, 255, 0.08)'
  const all: ReadonlyArray<{ key: TabKey; label: string; icon: IconName }> = [
    ...tabs,
    { key: 'search', label: '検索', icon: 'search' },
  ]
  return (
    <Glass
      accessibilityRole="tablist"
      style={{
        width: sideTabBarWidth,
        borderRadius: sideTabBarWidth / 2,
        padding: 3,
      }}
    >
      {all.map((t) => {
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
              height: sideTabHeight,
              borderRadius: (sideTabBarWidth - 6) / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? pill : undefined,
            }}
          >
            <Icon
              name={t.icon}
              size={24}
              color={on ? 'gold' : 'inkSecondary'}
            />
            {t.key === 'friends' && friendsBadge > 0 ? (
              <CountBadge
                count={friendsBadge}
                size="small"
                style={{ position: 'absolute', top: 6, right: 2 }}
              />
            ) : null}
          </Pressable>
        )
      })}
    </Glass>
  )
}

/** Props of BottomChrome. */
export interface BottomChromeProps {
  /** The strip's content, drawn in its glass capsule. Leave out to draw no strip. */
  readonly strip?: ReactNode
  /** The tab bar. Leave out to draw none (the search screen draws its own row). */
  readonly tabs?: TabBarStandInProps
  /** What takes the tab bar's slot at the bottom of the page instead (the search field). */
  readonly slot?: ReactNode
  /** Drawn just above the strip (a field that rides on the strip). */
  readonly children?: ReactNode
}

/**
 * The strip and the tab bar placed as the OS places them: stacked at the bottom of the screen
 * (a capsule in the middle on a page wider than any iPhone), or, on a screen with a side band
 * (iPhone Duo), the tab bar upright at the bottom of the band and the strip at the bottom of the
 * content area in the middle. Stand-in for web and the gallery.
 * @returns Chrome overlay.
 */
export function BottomChrome({
  strip,
  tabs,
  slot,
  children,
}: BottomChromeProps) {
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const band = useSideBand()
  const bottom = chromeBottom(insets.bottom, band)
  const height = stripHeightIn(band)
  const capsule =
    strip === undefined ? null : (
      <Glass
        style={{
          height,
          borderRadius: height / 2,
          justifyContent: 'center',
        }}
      >
        {strip}
      </Glass>
    )
  if (band) {
    const place = stripFrame(band.pageWidth, insets.bottom, band)
    return (
      <>
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: place.left,
            width: place.width,
            bottom,
            gap: stripGap,
          }}
        >
          {children}
          {capsule}
        </View>
        {tabs ? (
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              left: band.left + (band.width - sideTabBarWidth) / 2,
              bottom,
            }}
          >
            <SideTabBarStandIn {...tabs} />
          </View>
        ) : null}
      </>
    )
  }
  const span = bottomBarSpan(frame.width)
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: span.left,
        width: span.width,
        bottom,
      }}
    >
      {children}
      {capsule ? (
        <View style={{ marginBottom: stripGap }}>{capsule}</View>
      ) : null}
      {slot ??
        (tabs ? (
          <View style={{ height: tabBarHeight }}>
            <TabBarStandIn {...tabs} />
          </View>
        ) : (
          <View style={{ height: tabBarHeight }} />
        ))}
    </View>
  )
}
