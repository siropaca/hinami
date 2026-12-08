import { Pressable } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Text } from './Text'

/**
 * 前にも: one gold sentence that the same item was kept before (which time, when, the feeling), and
 * opens that earlier record. The confirm card and 食事の詳細 share it.
 */
export function PreviousLine({
  text,
  onPress,
}: {
  /** 4回目です。前回は11月25日で、大好きでした。 */
  readonly text: string
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityHint="前の記録を開きます"
      style={({ pressed }) => ({
        minHeight: 44,
        paddingVertical: s('space2'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <Icon name="previous" size={18} color="gold" />
      <Text variant="subhead" color="gold" style={{ flex: 1 }}>
        {text}
      </Text>
    </Pressable>
  )
}
