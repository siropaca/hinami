import { type StyleProp, View, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/theme'
import { Text } from './Text'

/*
 * The marks of what is new and not seen yet: a dot (a notice, a thread) and a count (the tab,
 * メッセージ 2). Both are shu everywhere, as the OS draws its own badges red: new is told by one
 * colour across the app (direction.md 「色」). The ring around a friend with a meal not opened
 * stays gold, as it is not a mark but the frame of the face.
 */

/**
 * The small shu dot of something not seen yet (お知らせ, a thread). Silent to the screen reader:
 * the row says 未読 in its own label.
 */
export function UnreadDot({
  size = 8,
  style,
}: {
  readonly size?: number
  readonly style?: StyleProp<ViewStyle>
}) {
  const { colors } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.shu,
        },
        style,
      ]}
    />
  )
}

/** Sizes of the count: the tab's is a touch smaller than one in a row. */
const countSizes = {
  regular: { height: 18, padding: 5, fontSize: 11, lineHeight: 13 },
  small: { height: 16, padding: 4, fontSize: 10, lineHeight: 12 },
} as const

/**
 * A count in a small shu capsule (the 友だち tab, the メッセージ button). It keeps its size whatever the
 * text size, as the OS badge does, so it never covers the label it sits on.
 */
export function CountBadge({
  count,
  size = 'regular',
  style,
}: {
  readonly count: number
  readonly size?: keyof typeof countSizes
  readonly style?: StyleProp<ViewStyle>
}) {
  const { colors } = useTheme()
  const m = countSizes[size]
  return (
    <View
      style={[
        {
          minWidth: m.height,
          height: m.height,
          borderRadius: m.height / 2,
          paddingHorizontal: m.padding,
          backgroundColor: colors.shu,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text
        variant="caption2"
        color="onShu"
        allowFontScaling={false}
        style={{
          fontSize: m.fontSize,
          lineHeight: m.lineHeight,
          fontWeight: '600',
        }}
      >
        {String(count)}
      </Text>
    </View>
  )
}
