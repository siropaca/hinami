import { quietMotion } from '@hinami/design'
import { Animated, Pressable } from 'react-native'
import { useAnimatedTo } from '../../components/Motion'
import { useTheme } from '../../theme/theme'

/** Props of Toggle. */
export interface ToggleProps {
  readonly value: boolean
  readonly onChange?: (on: boolean) => void
  readonly label: string
}

/** Size of the iOS switch, in points. */
const track = { width: 51, height: 31, thumb: 27 } as const

/**
 * A stand-in for the iOS switch on web (react-native-web draws a Material switch). The thumb
 * slides with quiet motion; the track turns ink when on (the thumb takes the paper color).
 */
export function Toggle({ value, onChange, label }: ToggleProps) {
  const { colors } = useTheme()
  const x = useAnimatedTo(value ? 1 : 0, quietMotion.slideMs)
  const left = x.interpolate({
    inputRange: [0, 1],
    outputRange: [2, track.width - track.thumb - 2],
  })
  return (
    <Pressable
      onPress={() => onChange?.(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={6}
      style={{
        width: track.width,
        height: track.height,
        borderRadius: track.height / 2,
        backgroundColor: value ? colors.ink : colors.rule,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: 2,
          left,
          width: track.thumb,
          height: track.thumb,
          borderRadius: track.thumb / 2,
          backgroundColor: value ? colors.paper : '#FFFFFF',
          boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
        }}
      />
    </Pressable>
  )
}
