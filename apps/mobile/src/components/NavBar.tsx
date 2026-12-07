import { type ReactNode, useEffect } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassIconButton } from './Controls'
import { useSideBand } from './PhoneFrame'
import { Text } from './Text'

/** Height of the floating navigation row. */
export const navBarHeight = 52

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

/** Where the buttons start in the side band: under the time and the battery. */
const sideBandButtonsTop = 172

/** Gap between the buttons stacked in the side band. */
const sideBandButtonGap = 12

/** Size of a round glass button (GlassIconButton). */
const buttonSize = 44

/** Props of NavBar. */
export interface NavBarProps {
  readonly onBack?: () => void
  /** Close (sheets and full-screen covers). Always drawn at the top right; back stays left. */
  readonly onClose?: () => void
  readonly onMore?: () => void
  /** A small centered title that appears in the bar (inline title). */
  readonly title?: string
  readonly right?: ReactNode
}

/**
 * The iOS 26 navigation row: round glass buttons floating over the paper. Back is at the left,
 * close is always at the right (作り手の判断, 2026-11-29). Large titles are part of the page.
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
  const count = [onClose, onBack, right, onMore].filter(Boolean).length
  const report = band?.onButtons
  useEffect(() => {
    report?.(count)
  }, [report, count])
  if (band) {
    // iPhone Duo: the OS stacks the buttons in the band at the right edge, under the status. On
    // a spread the right page's buttons follow the left page's (the order is to be checked on
    // the device). The inline title is not drawn there (to be checked on the device).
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
      </View>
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
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 20,
      }}
    >
      {onBack ? (
        <GlassIconButton icon="back" label="戻る" onPress={onBack} />
      ) : null}
      <View style={{ flex: 1, alignItems: 'center' }} pointerEvents="none">
        {title ? (
          <Text
            variant="subhead"
            numberOfLines={1}
            style={{ fontWeight: '600' }}
          >
            {title}
          </Text>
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
