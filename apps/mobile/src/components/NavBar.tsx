import type { SpaceName } from '@hinami/design'
import { Children, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  Animated,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpace } from '../theme/theme'
import { GlassIconButton } from './Controls'
import { Glass } from './Glass'
import { useAnimatedTo } from './Motion'
import { useSideBand } from './PhoneFrame'
import { ScrollEdge } from './ScrollEdge'
import { Text } from './Text'

/** Height of the floating navigation row. */
export const navBarHeight = 52

/** How far the navigation row's buttons stand in from the screen's edges. */
export const navBarInset = 16

/**
 * Room the navigation row takes at the top of the page: none when the OS puts the buttons in the
 * side band (iPhone Duo), so the page starts higher there, except on the pages of a spread, which
 * keep it so both pages start on the same line.
 * @returns Points.
 */
export function useNavBarSpace(): number {
  const band = useSideBand()
  return band && !band.barRoom ? 0 : navBarHeight
}

/**
 * Room between the floating buttons' row and the first line of the page under it: 16pt under
 * the row, 20pt under a button. With nothing behind the buttons, a title right under them read
 * as touching them (2026-12-08, the maker: 「ヘッダーのボタンとページの見出しが近い」).
 */
export const pageTopGap: SpaceName = 'space4'

/**
 * Where the page starts under a row of the given height: the row, then pageTopGap. With no row
 * (its buttons went to the side band), the page starts right under the status bar.
 * @param row - Height of the row (0 when there is none).
 * @returns Points under the status bar.
 */
export function useUnderRow(row: number): number {
  const s = useSpace()
  return row > 0 ? row + s(pageTopGap) : 0
}

/**
 * Where a page under the navigation row starts (see useUnderRow).
 * @returns Points from the top of the screen.
 */
export function usePageTop(): number {
  const insets = useSafeAreaInsets()
  return insets.top + useUnderRow(useNavBarSpace())
}

/** Where the buttons start in the side band: under the time and the battery. */
const sideBandButtonsTop = 172

/** Gap between the buttons stacked in the side band. */
const sideBandButtonGap = 12

/** Size of a round glass button (GlassIconButton). */
const buttonSize = 44

/**
 * The buttons the OS stacks in the side band (iPhone Duo, closed, and open like a book), under the
 * time and the battery: a navigation row's (close, back, 「…」) and a tab's toolbar (日々の見方と
 * 設定, 友だちのメッセージと QR, 検索の地図), which are made as the navigation bar's buttons and
 * moved there by the OS (direction.md "OS との分担"). On a spread the right page's follow the left
 * page's, so it tells the spread how many it holds. Draw it at the page's origin (a direct child
 * of the page's root), as its place is measured from the page's edges.
 * @returns The stacked buttons, or nothing on a screen without the band.
 */
export function SideBandButtons({
  children,
}: {
  readonly children: ReactNode
}) {
  const band = useSideBand()
  const count = Children.toArray(children).length
  const report = band?.onButtons
  useEffect(() => {
    report?.(count)
  }, [report, count])
  if (!band) return null
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top:
          sideBandButtonsTop +
          (band.buttonsBefore ?? 0) * (buttonSize + sideBandButtonGap),
        left: band.left,
        width: band.width,
        alignItems: 'center',
        gap: sideBandButtonGap,
        zIndex: 20,
      }}
    >
      {children}
    </View>
  )
}

/** How far the light blur under the buttons reaches below their row before it is gone. */
const softEdgeBelowRow: SpaceName = 'space6'

/**
 * The light blur behind a navigation row's buttons (back, close, 「…」) once the page under them
 * has scrolled: it fades out downward, below the row (2026-12-09, the maker: buttons alone get
 * a lighter blur too). Nothing is drawn when the buttons went to the side band (iPhone Duo), as
 * no row is left at the top. Draw it beside the page's scroll, under the NavBar.
 * @returns The blur, or nothing.
 */
export function NavBarEdge({ visible }: { readonly visible: boolean }) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const s = useSpace()
  if (band) return null
  return (
    <ScrollEdge
      soft
      visible={visible}
      height={insets.top + navBarHeight + s(softEdgeBelowRow)}
      fadeFrom={insets.top + navBarHeight / 2}
    />
  )
}

/** What useTitleUnderRow gives: whether the title is under the row, and where to attach it. */
export interface TitleUnderRow {
  /** The title has gone up under the row: pass it to NavBar's scrolledTitle. */
  readonly under: boolean
  /** Give to the page's ScrollView (or Screen). */
  readonly onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void
  /** Give to the title's Text. */
  readonly onTitleLayout: (e: LayoutChangeEvent) => void
  /**
   * Give to each view the title sits in, between the scroll's content and the title, each with
   * its own key; none when the title stands straight in the content.
   */
  readonly onWrapperLayout: (key: string) => (e: LayoutChangeEvent) => void
}

/**
 * Follows whether a page's own title has gone up under the navigation row, for NavBar's
 * scrolledTitle. The title counts as gone once its lower edge has passed under the row.
 * @returns Whether the title is under the row, and the handlers to give.
 */
export function useTitleUnderRow(): TitleUnderRow {
  const insets = useSafeAreaInsets()
  const rowBottom = insets.top + useNavBarSpace()
  const [under, setUnder] = useState(false)
  const at = useRef<{
    scroll: number
    title: number
    wrappers: Record<string, number>
  }>({ scroll: 0, title: Infinity, wrappers: {} })
  const update = () => {
    const { scroll, title, wrappers } = at.current
    const top = Object.values(wrappers).reduce((sum, y) => sum + y, 0)
    const next = top + title - scroll <= rowBottom
    setUnder((prev) => (prev === next ? prev : next))
  }
  return {
    under,
    onScroll: (e) => {
      at.current.scroll = e.nativeEvent.contentOffset.y
      update()
    },
    onTitleLayout: (e) => {
      const { y, height } = e.nativeEvent.layout
      at.current.title = y + height
      update()
    },
    onWrapperLayout: (key) => (e) => {
      at.current.wrappers[key] = e.nativeEvent.layout.y
      update()
    },
  }
}

/** How long the row's title takes to come and go. */
const titleFadeMs = 160

/** Props of NavBar. */
export interface NavBarProps {
  readonly onBack?: () => void
  /** Close (sheets and full-screen covers). Always drawn at the top right; back stays left. */
  readonly onClose?: () => void
  readonly onMore?: () => void
  /**
   * The name of a page with no title of its own, where a map or a camera always lies behind the
   * row: in a glass capsule like the buttons, so it reads on the picture.
   */
  readonly title?: string
  /**
   * The page's own title, repeated in the row only once it has scrolled up under the row (as iOS
   * large titles do): while the page shows its name, the row does not say it again. Text only,
   * no capsule: by then the blur behind the row (NavBarEdge) is there to read it on (2026-12-10,
   * 作り手の指摘「スクロールがない時はヘッダーの名前は出さなくていい」「その時のヘッダーの名前は
   * テキストだけでヘッダーの中央に表示」). Follow the title with useTitleUnderRow.
   */
  readonly scrolledTitle?: { readonly text: string; readonly shown: boolean }
  readonly right?: ReactNode
}

/**
 * The iOS 26 navigation row: round glass buttons floating over the page; what scrolls passes
 * under (2026-12-08, the maker: not a header, only the buttons float), lightly blurred once the
 * page has scrolled (NavBarEdge, drawn by the page's scroll).
 * Back is at the left, close is always at the right (作り手の判断, 2026-11-29). Large titles are
 * part of the page.
 * Beside the list it came from (a spread's right page) there is no back button.
 */
export function NavBar({
  onBack: back,
  onClose,
  onMore,
  title,
  scrolledTitle,
  right,
}: NavBarProps) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const onBack = band?.besideList ? undefined : back
  const shown = useAnimatedTo(scrolledTitle?.shown ? 1 : 0, titleFadeMs)
  // The title sits at the middle of the screen, not of the room the buttons leave, and keeps as
  // far from both edges as the wider side's buttons reach, so a long name never runs under them.
  const buttonsLeft = onBack ? 1 : 0
  const buttonsRight = (right ? 1 : 0) + (onMore ? 1 : 0) + (onClose ? 1 : 0)
  const sideButtons = Math.max(buttonsLeft, buttonsRight)
  const titleInset =
    navBarInset +
    (sideButtons > 0 ? sideButtons * buttonSize + (sideButtons - 1) * 8 + 8 : 0)
  if (band) {
    // iPhone Duo: the OS stacks the buttons in the band at the right edge, under the status (the
    // order is to be checked on the device). The inline title is not drawn there (to be checked
    // on the device).
    return (
      <SideBandButtons>
        {onClose ? (
          <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        ) : null}
        {onBack ? (
          <GlassIconButton icon="back" label="戻る" onPress={onBack} />
        ) : null}
        {right}
        {onMore ? (
          <GlassIconButton icon="more" label="その他の操作" onPress={onMore} />
        ) : null}
      </SideBandButtons>
    )
  }
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top,
        left: 0,
        right: 0,
        height: navBarHeight,
        paddingHorizontal: navBarInset,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 20,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: titleInset,
          right: titleInset,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        pointerEvents="none"
      >
        {scrolledTitle ? (
          <Animated.View
            style={{ opacity: shown, maxWidth: '100%' }}
            accessibilityElementsHidden={!scrolledTitle.shown}
            importantForAccessibility={
              scrolledTitle.shown ? 'auto' : 'no-hide-descendants'
            }
          >
            <Text
              variant="subhead"
              accessibilityRole="header"
              numberOfLines={1}
              style={{ fontWeight: '600' }}
            >
              {scrolledTitle.text}
            </Text>
          </Animated.View>
        ) : title ? (
          <Glass
            style={{
              maxWidth: '100%',
              minHeight: buttonSize,
              borderRadius: buttonSize / 2,
              paddingHorizontal: 16,
              justifyContent: 'center',
            }}
          >
            <Text
              variant="subhead"
              accessibilityRole="header"
              numberOfLines={1}
              style={{ fontWeight: '600' }}
            >
              {title}
            </Text>
          </Glass>
        ) : null}
      </View>
      {onBack ? (
        <GlassIconButton icon="back" label="戻る" onPress={onBack} />
      ) : null}
      <View style={{ flex: 1 }} />
      {right}
      {onMore ? (
        <GlassIconButton icon="more" label="その他の操作" onPress={onMore} />
      ) : null}
      {onClose ? (
        <View style={{ marginLeft: onMore || right ? 8 : 0 }}>
          <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        </View>
      ) : null}
    </View>
  )
}
