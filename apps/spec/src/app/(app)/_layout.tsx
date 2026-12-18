import { DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import { OverlayHost } from '../../components/Overlay'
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
 * The app, on a device's screen: the tabs and the screens that cover them (ようこそ, and later
 * the camera, the sheets), and over everything the layer for the OS's alerts.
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
        <OverlayHost />
      </ThemeProvider>
    </DeviceStage>
  )
}
