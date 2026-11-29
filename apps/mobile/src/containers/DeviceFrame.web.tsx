import type { ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { PhoneFrame } from '../components/PhoneFrame'
import { useTheme } from '../theme/theme'

/**
 * On a wide browser, the web mock is shown inside a stand-in iPhone in the middle of the page.
 * On a phone browser it fills the screen.
 */
export function DeviceFrame({ children }: { readonly children: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const { appearance } = useTheme()
  if (width < 560) return <View style={{ flex: 1 }}>{children}</View>
  const frameHeight = Math.min(874, height - 48)
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: appearance === 'light' ? '#E4DED3' : '#0B0A08',
      }}
    >
      <PhoneFrame height={frameHeight}>{children}</PhoneFrame>
    </View>
  )
}
