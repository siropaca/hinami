import { Pressable } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { IconLabel } from './Controls'

/**
 * 前にも: one gold sentence that the same item was kept before (which time, when, the feeling). It
 * opens これまでの記録, every earlier time in one sheet, where one time is chosen to open. The
 * confirm card, 写真なしで記録 and 食事の詳細 share it.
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
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <IconLabel
        icon="previous"
        label={text}
        variant="subhead"
        color="gold"
        fill
      />
    </Pressable>
  )
}
