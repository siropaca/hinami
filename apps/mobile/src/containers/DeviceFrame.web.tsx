import type { ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { PageContext, PhoneFrame } from '../components/PhoneFrame'
import { useTheme } from '../theme/theme'

/**
 * On a wide browser, the web mock is shown inside a stand-in iPhone in the middle of the page.
 * On a phone browser it fills the screen.
 */
export function DeviceFrame({ children }: { readonly children: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const { appearance } = useTheme()
  if (width < 560)
    return (
      // expo-router gives a zero frame and zero insets on web, and the screens size their
      // prints and bars from the frame, so the page is laid out here as the stand-in iPhone
      // does: the browser's own size. The browser keeps its bars and the safe areas itself.
      <PageContext layout={{ x: 0, width, height, top: 0, bottom: 0 }}>
        <View style={{ flex: 1 }}>{children}</View>
      </PageContext>
    )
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
