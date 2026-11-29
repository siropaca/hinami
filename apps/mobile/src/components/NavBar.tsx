import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassIconButton } from './Controls'
import { Text } from './Text'

/** Height of the floating navigation row. */
export const navBarHeight = 52

/** Props of NavBar. */
export interface NavBarProps {
  readonly onBack?: () => void
  /** Close instead of back (sheets and full-screen covers). */
  readonly onClose?: () => void
  readonly onMore?: () => void
  /** A small centered title that appears in the bar (inline title). */
  readonly title?: string
  readonly right?: ReactNode
}

/**
 * The iOS 26 navigation row: round glass buttons floating over the paper. Large titles are
 * part of the page, not of this bar.
 */
export function NavBar({ onBack, onClose, onMore, title, right }: NavBarProps) {
  const insets = useSafeAreaInsets()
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
      {onClose ? (
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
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
    </View>
  )
}
