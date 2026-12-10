import { Pressable } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Text } from './Text'

/**
 * 前にも: one gold sentence that the same item was kept before (which time, when, the feeling). It
 * opens これまでの記録, every earlier time in one sheet, where one time is chosen to open. The
 * confirm card, 写真なしで残す and 食事の詳細 share it.
 */
export function PreviousLine({
  text,
  onPress,
}: {
  /** 4回目です。前回は11月25日で「大好き」でした。 */
  readonly text: string
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="これまでの記録が開きます"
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
