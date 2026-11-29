import { Stack } from 'expo-router'
import { useTheme } from '../../../../theme/theme'

/** Each tab keeps its own stack, so details open inside the tab and the strip stays. */
export default function TabStack() {
  const { colors } = useTheme()
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
      }}
    />
  )
}
