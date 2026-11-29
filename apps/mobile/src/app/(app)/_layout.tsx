import { Stack } from 'expo-router'
import { DeviceFrame } from '../../containers/DeviceFrame'
import { useTheme } from '../../theme/theme'

/** The app: tabs, plus the camera, the sheets and the full screens that cover them. */
export default function AppLayout() {
  const { colors } = useTheme()
  return (
    <DeviceFrame>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
    </DeviceFrame>
  )
}
