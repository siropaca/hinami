import {
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  useFonts,
} from '@expo-google-fonts/cormorant-garamond'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Platform } from 'react-native'
import { MockStoreProvider } from '../mock/store'
import { ThemeProvider, useTheme } from '../theme/theme'

/** The root stack: the app, and the gallery of all screens (web). */
function RootStack() {
  const { colors, appearance } = useTheme()
  return (
    <>
      <StatusBar style={appearance === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen name="(app)" />
        <Stack.Screen name="gallery" />
      </Stack>
    </>
  )
}

// The app is Japanese: the browser needs this for phrase-aware line breaking (word-break: auto-phrase).
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.lang = 'ja'
}

/** Loads the bundled numerals font, then provides the theme and the mock store. */
export default function RootLayout() {
  const [loaded] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
  })
  if (!loaded) return null
  return (
    <ThemeProvider>
      <MockStoreProvider>
        <RootStack />
      </MockStoreProvider>
    </ThemeProvider>
  )
}
