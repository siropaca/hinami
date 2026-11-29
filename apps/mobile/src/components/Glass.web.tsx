import { View, type ViewProps } from 'react-native'
import { useTheme } from '../theme/theme'

/** Props of Glass. */
export interface GlassProps extends ViewProps {
  readonly interactive?: boolean
}

/**
 * A stand-in for the OS Liquid Glass on web: a blurred, slightly lifted translucent layer.
 * These values are not design tokens; the real glass is drawn by iOS.
 */
export function Glass({
  interactive: _interactive,
  style,
  ...rest
}: GlassProps) {
  const { appearance } = useTheme()
  const light = appearance === 'light'
  return (
    <View
      style={[
        {
          backgroundColor: light
            ? 'rgba(252, 250, 246, 0.72)'
            : 'rgba(44, 40, 35, 0.62)',
          borderColor: light
            ? 'rgba(255, 255, 255, 0.9)'
            : 'rgba(255, 255, 255, 0.12)',
          borderWidth: 0.5,
          boxShadow: light
            ? '0 6px 24px rgba(40, 30, 10, 0.10), 0 1px 2px rgba(40, 30, 10, 0.06), inset 0 1px 0 rgba(255,255,255,0.8)'
            : '0 6px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.10)',
          // react-native-web passes this through to CSS.
          backdropFilter: 'blur(18px) saturate(1.6)',
        } as ViewProps['style'],
        style,
      ]}
      {...rest}
    />
  )
}
