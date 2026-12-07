import { useSegments } from 'expo-router'

/**
 * Screens that open without the tab bar and いまの食事の帯: a conversation with one friend (スレッド),
 * where the field to write sits at the bottom, as in LINE and WhatsApp. With the bars and a
 * large text size, the field, the strip and the tab bar took about 40% of an iPhone SE.
 */
const withoutBars: readonly string[] = ['thread']

/**
 * Whether the screen open now hides the tab bar and the strip.
 * @returns True inside a screen listed in withoutBars.
 */
export function useBarsHidden(): boolean {
  const segments = useSegments() as string[]
  return segments.some((s) => withoutBars.includes(s))
}
