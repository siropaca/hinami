import type { ReactNode } from 'react'
import { View, type ViewStyle } from 'react-native'
import { useSpace, useTheme } from '../../theme/theme'

/**
 * The title slip pasted on a bound book's cover (題簽): paper, framed by an ink line and a finer
 * one inside it, as the album covers and the entrances on 暦 show their titles.
 */
export function TitleSlip({
  children,
  style,
  roomy,
}: {
  readonly children: ReactNode
  readonly style?: ViewStyle
  /** More room inside (the cover). */
  readonly roomy?: boolean
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={[
        {
          backgroundColor: colors.paper,
          borderRadius: 2,
          padding: 3,
        },
        style,
      ]}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: colors.ink,
          borderRadius: 1.5,
          padding: 2,
        }}
      >
        <View
          style={{
            borderWidth: 0.6,
            borderColor: colors.ink,
            borderRadius: 1,
            paddingVertical: roomy ? s('space4') : s('space2'),
            paddingHorizontal: roomy ? s('space5') : s('space3'),
            gap: roomy ? s('space1') : 2,
          }}
        >
          {children}
        </View>
      </View>
    </View>
  )
}
