import { DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { DeviceStage } from '../../frame/DeviceStage'

/**
 * The router's theme with clear grounds: the paper (and its grain) is the device screen's, so
 * the router's screens and cards must not paint their own gray over it.
 */
const clearGrounds = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: 'transparent',
    card: 'transparent',
  },
}

/**
 * The app, on a device's screen: the tabs now, and later the screens that cover them (the
 * camera, the sheets).
 */
export default function AppLayout() {
  return (
    <DeviceStage>
      <ThemeProvider value={clearGrounds}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </ThemeProvider>
    </DeviceStage>
  )
}
