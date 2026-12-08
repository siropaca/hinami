import type { ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { PageContext, PhoneFrame } from '../components/PhoneFrame'
import { useTheme } from '../theme/theme'

/**
 * Least room at the top of the page in a phone's browser tab, where the browser's own bar is
 * right above it and there is no status bar: the floating buttons would touch the bar.
 */
const browserTopMin = 12

/**
 * The page in a phone's browser. expo-router gives a zero frame and zero insets on web, and the
 * screens size their prints and bars from them, so the page is laid out here as the stand-in
 * iPhone does: the browser's own size, and the safe areas the browser reports (opened from the
 * home screen, the mock fills the screen under the status bar, as the app does).
 * @returns The page.
 */
function BrowserPage({ children }: { readonly children: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  return (
    <PageContext
      layout={{
        x: 0,
        width,
        height,
        top: Math.max(insets.top, browserTopMin),
        bottom: insets.bottom,
      }}
    >
      <View style={{ flex: 1 }}>{children}</View>
    </PageContext>
  )
}

/**
 * On a wide browser, the web mock is shown inside a stand-in iPhone in the middle of the page.
 * On a phone browser it fills the screen.
 */
export function DeviceFrame({ children }: { readonly children: ReactNode }) {
  const { width, height } = useWindowDimensions()
  const { appearance } = useTheme()
  if (width < 560)
    return (
      // The library's own provider measures the safe areas from the browser (env()).
      <SafeAreaProvider style={{ flex: 1 }}>
        <BrowserPage>{children}</BrowserPage>
      </SafeAreaProvider>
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
