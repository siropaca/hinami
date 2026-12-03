import { Pressable } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Text } from './Text'

/**
 * 前にも: one gold line that the same item was kept before (when, the feeling, which time), and
 * opens that earlier record. The confirm card and 食事の詳細 share it.
 */
export function PreviousLine({
  text,
  onPress,
}: {
  /** 前にも · 10/3 · 大好き · 3度目. */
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
