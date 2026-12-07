import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassIconButton } from './Controls'
import { useSideBand } from './PhoneFrame'
import { Text } from './Text'

/** Height of the floating navigation row. */
export const navBarHeight = 52

/**
 * Room the navigation row takes at the top of the page: none when the OS puts the buttons in the
 * side band (iPhone Duo, closed), so the page starts higher there.
 * @returns Points.
 */
export function useNavBarSpace(): number {
  return useSideBand() ? 0 : navBarHeight
}

/** Where the buttons start in the side band: under the time and the battery. */
const sideBandButtonsTop = 172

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
 */
export function NavBar({ onBack, onClose, onMore, title, right }: NavBarProps) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  if (band) {
    // iPhone Duo, closed: the OS stacks the buttons in the band at the right edge, under the
    // status. The inline title is not drawn there (to be checked on the device).
    return (
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: sideBandButtonsTop,
          left: band.pageWidth,
          width: band.width,
          alignItems: 'center',
          gap: 12,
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
