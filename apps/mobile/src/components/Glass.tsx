import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { View, type ViewProps } from 'react-native'
import { useTheme } from '../theme/theme'

/** Props of Glass. */
export interface GlassProps extends ViewProps {
  /** Lets the glass react to touch (buttons on glass). */
  readonly interactive?: boolean
}

/**
 * The control layer's glass. On iOS 26 and later it is the OS Liquid Glass with no tint added
 * (patterns.md "操作の層と紙面の層 (OS との分担)"); older systems get a quiet translucent paper.
 */
export function Glass({ interactive, style, ...rest }: GlassProps) {
  const { appearance, colors } = useTheme()
  if (isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme={appearance}
        style={style}
        {...rest}
      />
    )
  }
  return (
    <View
      style={[
        {
          backgroundColor: `${colors.paper}F0`,
          borderColor: colors.rule,
          borderWidth: 0.5,
        },
        style,
      ]}
      {...rest}
    />
  )
}
