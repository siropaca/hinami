import { feelingStamp } from '@hinami/design'
import { type Feeling, feelingLabel, feelingOrder } from '@hinami/domain'
import { Pressable, View } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Text } from './Text'

/** Props of FeelingStamp. */
export interface FeelingStampProps {
  readonly feeling: Feeling
  readonly pressed?: boolean
  readonly onPress?: () => void
  /** Show a pressed stamp as a label only (in details), without a button role. */
  readonly static?: boolean
  /** Grow to share the row's width (the four answers are justified across the row). */
  readonly grow?: boolean
}

/**
 * One feeling stamp: a horizontal square seal with the word in mincho.
 * Pressed stamps are filled with ink and the word and inner frame show the paper color.
 * Never tilted, never grained, never colored per feeling.
 */
export function FeelingStamp({
  feeling,
  pressed = false,
  onPress,
  static: isStatic,
  grow,
}: FeelingStampProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const ink = colors.ink
  const fg = pressed ? colors.paper : ink
  const body = (
    <View
      style={{
        borderWidth: feelingStamp.outerStroke,
        borderColor: ink,
        borderRadius: feelingStamp.radius,
        backgroundColor: pressed ? ink : 'transparent',
        padding: feelingStamp.innerInset - feelingStamp.innerStroke,
        flexGrow: grow ? 1 : 0,
      }}
    >
      <View
        style={{
          borderWidth: feelingStamp.innerStroke,
          borderColor: fg,
          borderRadius: Math.max(1, feelingStamp.radius - 1.5),
          paddingVertical:
            s(feelingStamp.paddingVertical) - feelingStamp.innerInset - 2,
          paddingHorizontal:
            s(feelingStamp.paddingHorizontal) - feelingStamp.innerInset - 2,
          alignItems: 'center',
        }}
      >
        <Text variant="nameSmall" color={fg} numberOfLines={1}>
          {feelingLabel[feeling]}
        </Text>
      </View>
    </View>
  )
  if (isStatic || !onPress) return body
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={feelingLabel[feeling]}
      accessibilityState={{ selected: pressed }}
      hitSlop={4}
      style={({ pressed: down }) => ({
        opacity: down ? 0.7 : 1,
        flexGrow: grow ? 1 : 0,
      })}
    >
      {body}
    </Pressable>
  )
}

/** Props of FeelingRow. */
export interface FeelingRowProps {
  readonly value?: Feeling
  readonly onChange?: (f: Feeling) => void
}

/**
 * The four feeling stamps, justified across the row: each stamp keeps its word's width and the
 * rest of the row is shared equally, so the row always spans the full width. They wrap at
 * large text sizes and each line is justified the same way.
 */
export function FeelingRow({ value, onChange }: FeelingRowProps) {
  const s = useSpace()
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(feelingStamp.gap),
      }}
    >
      {feelingOrder.map((f) => (
        <FeelingStamp
          key={f}
          feeling={f}
          pressed={value === f}
          onPress={onChange ? () => onChange(f) : undefined}
          grow
        />
      ))}
    </View>
  )
}
