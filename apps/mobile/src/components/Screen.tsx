import { screenMargin } from '@hinami/design'
import { type ReactNode, type Ref, useId } from 'react'
import {
  ScrollView,
  type ScrollViewInstance,
  type ScrollViewProps,
  View,
  type ViewStyle,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useSpace, useTheme } from '../theme/theme'
import { navBarHeight, useNavBarSpace } from './NavBar'
import { useChromeBottomSpace } from './TabBarStandIn'

/**
 * Width of the screen the component is drawn on (the device, not the browser window).
 * @returns Width in points.
 */
export function useScreenWidth(): number {
  return useSafeAreaFrame().width
}

/**
 * Width of the content between the side margins.
 * @returns Width in points.
 */
export function useContentWidth(): number {
  return useScreenWidth() - screenMargin * 2
}

/** Props of Screen. */
export interface ScreenProps extends ScrollViewProps {
  readonly children: ReactNode
  /** Leave room for the strip and the tab bar (screens inside tabs). */
  readonly withChrome?: boolean
  /** Extra space under the status bar (no navigation bar above). */
  readonly topSpace?: number
  readonly contentStyle?: ViewStyle
  /**
   * The header row (buttons, the wordmark) at the top of a tab: it stays while the page scrolls,
   * and the paper covers what passes under it (BarEdge). The large title stays in the page.
   */
  readonly header?: ReactNode
  /**
   * A NavBar (back, close) floats above the page: the page starts under it, and the paper covers
   * what passes under the bar, as under a header row.
   */
  readonly bar?: boolean
  /** The page's scroll, to bring a part into view (an item opened from elsewhere). */
  readonly ref?: Ref<ScrollViewInstance>
}

/**
 * A scrolling page of paper: side margins, the safe area on top, and room at the bottom for
 * the strip and the tab bar. A header row given to it is fixed above the scroll.
 */
export function Screen({
  children,
  withChrome = true,
  topSpace = 0,
  contentStyle,
  header,
  bar = false,
  ref,
  ...rest
}: ScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  const chromeSpace = useChromeBottomSpace()
  // A header row stays at the top of the page; a NavBar's buttons may go to the side band.
  const barBottom =
    insets.top + (header !== undefined ? navBarHeight : navSpace)
  const fixedTop = header !== undefined || bar
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        {...rest}
        ref={ref}
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            paddingTop: (fixedTop ? barBottom : insets.top) + topSpace,
            paddingHorizontal: screenMargin,
            paddingBottom: withChrome ? chromeSpace : insets.bottom + 24,
          },
          contentStyle,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {fixedTop ? <BarEdge height={barBottom} /> : null}
      {header ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: insets.top,
            left: screenMargin,
            right: screenMargin,
            height: navBarHeight,
            justifyContent: 'center',
            zIndex: 20,
          }}
        >
          {header}
        </View>
      ) : null}
      {fixedTop ? null : <TopEdge height={insets.top + 10} />}
    </View>
  )
}

/** How far the paper fades out below a fixed bar, into the page. */
const barFade = 20

/**
 * The paper under a fixed bar (a tab's header row, the bar of a thread): solid behind the bar,
 * so the wordmark and the buttons never sit on a scrolled photo, then a short fade into the
 * page instead of a hard line (the iOS 26 scroll edge, drawn on paper).
 * @returns A gradient overlay that does not take touches.
 */
export function BarEdge({ height }: { readonly height: number }) {
  const { colors } = useTheme()
  const id = `bar-${useId().replace(/:/g, '')}`
  const total = height + barFade
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: total,
        zIndex: 10,
      }}
    >
      <Svg width="100%" height={total} aria-hidden>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.paper} stopOpacity={1} />
            <Stop
              offset={height / total}
              stopColor={colors.paper}
              stopOpacity={1}
            />
            <Stop offset="1" stopColor={colors.paper} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={total} fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}

/**
 * The scroll edge under the status bar: the paper fades in so scrolled photos and text do not
 * collide with the time and the battery (the iOS 26 scroll edge effect, drawn on paper).
 * @returns A gradient overlay that does not take touches.
 */
export function TopEdge({ height }: { readonly height: number }) {
  const { colors } = useTheme()
  const id = `edge-${useId().replace(/:/g, '')}`
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}
    >
      <Svg width="100%" height={height} aria-hidden>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.paper} stopOpacity={1} />
            <Stop offset="0.55" stopColor={colors.paper} stopOpacity={0.85} />
            <Stop offset="1" stopColor={colors.paper} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}

/** A thin rule (罫). */
export function Rule({
  strong,
  style,
}: {
  readonly strong?: boolean
  readonly style?: ViewStyle
}) {
  const { colors } = useTheme()
  return (
    <View
      style={[
        { height: 1, backgroundColor: strong ? colors.ink : colors.rule },
        style,
      ]}
    />
  )
}

/**
 * A heading and the text that explains it, kept together as one block: space1 (4pt) between
 * them, so the space after the block stays the container's. Screen titles (titleLarge) and
 * their lead keep space2 instead (見出しと本文は詰める).
 */
export function HeadingGroup({
  children,
  style,
}: {
  readonly children: ReactNode
  readonly style?: ViewStyle
}) {
  const s = useSpace()
  return <View style={[{ gap: s('space1') }, style]}>{children}</View>
}
