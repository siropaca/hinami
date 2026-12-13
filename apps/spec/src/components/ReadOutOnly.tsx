import { Text as RNText, View } from 'react-native'

/** Props of ReadOutOnly. */
export interface ReadOutOnlyProps {
  readonly children: string
  /** Read out as a heading (VoiceOver's rotor goes from heading to heading). */
  readonly header?: boolean
}

/**
 * Words that VoiceOver reads but the screen does not show: a 1pt box that clips them and is
 * clear, out of the layout. The iOS app gives the same words to VoiceOver only.
 */
export function ReadOutOnly({ children, header = false }: ReadOutOnlyProps) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1,
        height: 1,
        overflow: 'hidden',
        opacity: 0,
      }}
    >
      <RNText accessibilityRole={header ? 'header' : 'text'}>{children}</RNText>
    </View>
  )
}
