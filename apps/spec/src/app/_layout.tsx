import { Slot } from 'expo-router'
import type { ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { MockSettingsProvider, useMockSettings } from '../frame/settings'
import { ThemeProvider } from '../theme/theme'

/** The theme from the mock's settings: the paper, the text size and the grain asked for. */
function SettingsTheme({ children }: { readonly children: ReactNode }) {
  const { settings } = useMockSettings()
  return (
    <ThemeProvider
      appearance={settings.theme === 'auto' ? undefined : settings.theme}
      textSize={settings.text === 'auto' ? undefined : settings.text}
      grain={settings.grain}
    >
      {children}
    </ThemeProvider>
  )
}

/**
 * The root: the browser's safe areas (read on a phone), the mock's settings from the URL, and the
 * theme. Under it, the app on a device's screen ((app)) and the gallery of every pattern.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1 }}>
      <MockSettingsProvider>
        <SettingsTheme>
          <Slot />
        </SettingsTheme>
      </MockSettingsProvider>
    </SafeAreaProvider>
  )
}
