import { Stack } from 'expo-router'

/**
 * A tab's own stack of pages: its first page now, the pages opened from it later. Each tab keeps
 * its stack when another tab is chosen (navigation.md "ページ (タブの中で開く)"). The paper is the
 * device screen's, so the pages are transparent.
 */
export default function TabStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    />
  )
}
