import type { SpaceName } from '@hinami/design'
import { Children, type ReactNode, useEffect } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpace } from '../theme/theme'
import { GlassIconButton } from './Controls'
import { Glass } from './Glass'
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

/** Props of NavBar. */
export interface NavBarProps {
  readonly onBack?: () => void
  /** Close (sheets and full-screen covers). Always drawn at the top right; back stays left. */
  readonly onClose?: () => void
  readonly onMore?: () => void
  /**
   * A small centered title (inline title): in a glass capsule like the buttons, as nothing lies
   * behind the row and the page passes under it (iOS 26 Messages shows whom you talk to so).
   */
  readonly title?: string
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
  right,
}: NavBarProps) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const onBack = band?.besideList ? undefined : back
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
      {onBack ? (
        <GlassIconButton icon="back" label="戻る" onPress={onBack} />
      ) : null}
      <View
        style={{ flex: 1, alignItems: 'center', paddingHorizontal: 8 }}
        pointerEvents="none"
      >
        {title ? (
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
