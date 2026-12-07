import { bottomEdgeMin, screenMargin } from '@hinami/design'
import {
  Children,
  type ReactNode,
  type Ref,
  useCallback,
  useId,
  useState,
} from 'react'
import {
  type LayoutChangeEvent,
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
import { navBarHeight, SideBandButtons, useNavBarSpace } from './NavBar'
import { useSideBand } from './PhoneFrame'
import { useChromeBottomSpace } from './TabBarStandIn'
import { compactMaxWidth } from './widePage'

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

/** Width of the page between the margins on the iPhone 17, the width the grids are drawn for. */
const referenceContentWidth = 402 - screenMargin * 2

/**
 * How many columns a grid of prints takes. On an iPhone, and on a page of a spread, it is the
 * grid's own count. On a page wider than any iPhone (the iPhone Duo's open inner screen held
 * upright), the grid adds columns rather than drawing larger prints: about as many more as the
 * extra width holds at the iPhone's print size, rounded to an even count (direction.md "広い画面").
 * A lone print stays alone.
 * @param base - Columns on an iPhone.
 * @param contentWidth - Width of the page between the margins.
 * @returns Columns.
 */
export function gridColumns(base: number, contentWidth: number): number {
  if (base <= 1 || contentWidth + screenMargin * 2 <= compactMaxWidth)
    return base
  const even = Math.round((base * contentWidth) / referenceContentWidth / 2) * 2
  return Math.max(base, even)
}

/** Columns of the even grid a meal's row of prints sits on, on a page wider than any iPhone. */
const wideMealRowColumns = 4

/**
 * How many columns a meal's row of prints (日々, その日の記録, その場所の食事) is set on. On an
 * iPhone, and on a page of a spread, its three prints fill the row. On a page wider than any
 * iPhone they sit on the page's even grid of four, the shelf's (direction.md "広い画面"), at a
 * print's size rather than spread out or shrunk.
 * @param contentWidth - Width between the margins.
 * @returns Columns.
 */
export function mealRowColumns(contentWidth: number): number {
  return contentWidth + screenMargin * 2 > compactMaxWidth
    ? wideMealRowColumns
    : 3
}

/**
 * How many columns a grid of prints takes on this page (see gridColumns).
 * @param base - Columns on an iPhone.
 * @returns Columns.
 */
export function useGridColumns(base: number): number {
  return gridColumns(base, useContentWidth())
}

/**
 * Room under what is fixed to the bottom of a screen: the safe area, or bottomEdgeMin on phones
 * without one (a home button, as on the iPhone SE), so the last line never touches the edge.
 * @param bottomInset - Safe area bottom.
 * @returns Points from the bottom edge.
 */
export function bottomEdge(bottomInset: number): number {
  return Math.max(bottomInset, bottomEdgeMin)
}

/**
 * Room under what is fixed to the bottom of this screen (see bottomEdge).
 * @returns Points from the bottom edge.
 */
export function useBottomEdge(): number {
  return bottomEdge(useSafeAreaInsets().bottom)
}

/**
 * What is fixed to the bottom of a screen or a sheet (完了, 品を足す and 直す, 消す and やめる),
 * on paper that fades in above it so the rows can scroll under, with bottomEdge below it. Put it
 * under a flexing scroll: whatever the detent and the text size, it stays at the bottom edge and
 * the rows above scroll instead of pushing it out (小さな画面の決まり).
 * @returns The fixed bar.
 */
export function BottomBar({
  children,
  inset = screenMargin,
}: {
  readonly children: ReactNode
  /** Side margins (the sheet's own, which grow with the text). */
  readonly inset?: number
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const edge = useBottomEdge()
  return (
    <View
      style={{
        paddingHorizontal: inset,
        paddingTop: s('space3'),
        paddingBottom: edge + s('space1'),
        backgroundColor: colors.paper,
        gap: s('space2'),
        boxShadow: `0 -16px 16px ${colors.paper}`,
      }}
    >
      {children}
    </View>
  )
}

/**
 * The height a part was given by the layout. Screens that must show everything at once (比べる,
 * 気持ちがまだの品, a page of the album) give a part the room that is left and fit their photos
 * into it, instead of guessing the height of the words around them.
 * @returns The height (0 until laid out) and the handler to put on the part's onLayout.
 */
export function useLaidOutHeight(): readonly [
  number,
  (e: LayoutChangeEvent) => void,
] {
  const [height, setHeight] = useState(0)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height)
    setHeight((prev) => (prev === h ? prev : h))
  }, [])
  return [height, onLayout]
}

/**
 * The least a first photo shrinks to: about a print of 日々 on an iPhone, so opening a record
 * never shows it smaller than the list did. Below it, the name is left under the strip.
 */
const leadPhotoMin = 120

/**
 * The height the first photo of a page that opens one thing (食事の詳細, the cover of 種類のページ)
 * may take, so the name under it shows above the strip on the first screen (direction.md "写真").
 * The photo keeps its ratio and is never cut: it shrinks, and the paper fills its sides. By this
 * rule rather than per device: the iPhone Duo held upright and the iPhone SE at large text had
 * the photo alone fill the first screen.
 * @param top - From the top of the screen to the photo, as it lies on the first screen.
 * @param under - Height of what must show under the photo (the gap and the name).
 * @returns The height, or undefined until both are laid out.
 */
export function useLeadPhotoRoom(
  top: number | undefined,
  under: number,
): number | undefined {
  const frame = useSafeAreaFrame()
  const bottom = useChromeBottomSpace()
  if (top === undefined || under <= 0) return undefined
  return Math.max(leadPhotoMin, Math.floor(frame.height - bottom - top - under))
}

/** Where a 3:4 viewfinder goes, and whether the bar above it lies on the photo. */
export interface FinderPlacement {
  /** From the top of the screen to the finder. */
  readonly top: number
  /** The bar is drawn over the finder (a short screen). */
  readonly overlaid: boolean
}

/**
 * Places a viewfinder that always spans the full width in 3:4. It sits under the bar when the
 * screen is tall enough; on a short screen (iPhone SE, iPhone Duo closed) it moves up under the
 * bar, only as far as the controls below need, so the bar's glass buttons lie on the photo.
 * Shrinking the finder by height instead would leave black bars at its sides.
 * @param screenHeight - Height of the screen.
 * @param topInset - Safe area top.
 * @param bar - Height of the bar above the finder, with its gap.
 * @param finderHeight - Height of the finder (the width over 3:4).
 * @param below - Room the controls under the finder need, the bottom edge included.
 * @returns Where the finder goes.
 */
export function placeFinder(
  screenHeight: number,
  topInset: number,
  bar: number,
  finderHeight: number,
  below: number,
): FinderPlacement {
  const under = topInset + bar
  if (under + finderHeight + below <= screenHeight)
    return { top: under, overlaid: false }
  return {
    top: Math.max(0, Math.min(under, screenHeight - below - finderHeight)),
    overlaid: true,
  }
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
   * The buttons of the header row (日々の見方と設定, 友だちのメッセージと QR, 検索の地図), at its
   * right. They are the navigation bar's buttons: on a screen with the side band (iPhone Duo) the
   * OS moves them there, while the header (the wordmark) stays on the page.
   */
  readonly toolbar?: readonly ReactNode[]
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
  toolbar,
  bar = false,
  ref,
  ...rest
}: ScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  const chromeSpace = useChromeBottomSpace()
  const buttons = toolbar ?? []
  // A header row stays at the top of the page, also when its buttons went to the side band, so
  // every tab's large title starts on the same line; a NavBar's row may go to the band.
  const row = header !== undefined || buttons.length > 0
  const barBottom = insets.top + (row ? navBarHeight : navSpace)
  const fixedTop = row || bar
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
      {row ? <TabHeader header={header} toolbar={buttons} /> : null}
      {fixedTop ? null : <TopEdge height={insets.top + 10} />}
    </View>
  )
}

/**
 * A tab's header row, fixed at the top of the page: what stays on the page (the wordmark) at the
 * left and the toolbar's buttons at the right. On a screen with the side band (iPhone Duo) the
 * buttons are stacked in the band instead, as the OS moves a toolbar there; the row keeps its
 * room. Draw it at the page's origin (a direct child of the page's root).
 * @returns The row, and the buttons in the band.
 */
export function TabHeader({
  header,
  toolbar = [],
}: {
  readonly header?: ReactNode
  readonly toolbar?: readonly ReactNode[]
}) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const buttons = Children.toArray(toolbar)
  return (
    <>
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top,
          left: screenMargin,
          right: screenMargin,
          height: navBarHeight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          zIndex: 20,
        }}
      >
        <View pointerEvents="box-none" style={{ flex: 1 }}>
          {header}
        </View>
        {band ? null : buttons}
      </View>
      {band && buttons.length > 0 ? (
        <SideBandButtons>{buttons}</SideBandButtons>
      ) : null}
    </>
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
