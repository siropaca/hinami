import { Stack } from 'expo-router'
import { useTheme } from '../../../theme/theme'

/**
 * はじめて開いたとき: ようこそ → 通知のお願い, pushed inside one full-screen cover that cannot be
 * swiped away (the account is made here). The app shows it when no one is signed in.
 */
export default function OnboardingLayout() {
  const { colors } = useTheme()
  return (
    <>
      <Stack.Screen
        options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}
      />
    </>
  )
}
