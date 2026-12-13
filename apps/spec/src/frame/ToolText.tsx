import { Text as RNText } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

/** Props of ToolText. */
export interface ToolTextProps {
  readonly children: string
  readonly color: string
  readonly size?: number
  readonly weight?: '400' | '600'
}

/**
 * Words of the mock's own tools (the desk view's switches, the gallery), in the system font at a
 * fixed size: they are not the app, and do not grow with the mock's text size.
 */
export function ToolText({
  children,
  color,
  size = 13,
  weight = '400',
}: ToolTextProps) {
  const { platform } = useTheme()
  return (
    <RNText
      allowFontScaling={false}
      style={{
        ...fontOf('sans', platform),
        fontSize: size,
        lineHeight: Math.round(size * 1.4),
        fontWeight: weight,
        color,
      }}
    >
      {children}
    </RNText>
  )
}
