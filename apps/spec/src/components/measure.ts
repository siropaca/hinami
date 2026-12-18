import { textStyles } from '@honome/design'
import { compactMaxWidth } from '../frame/devices'
import { contentWidth, useScreen } from '../frame/screen'
import { tokenScale } from '../theme/textSize'
import { useTheme } from '../theme/theme'

/**
 * About how many Japanese characters a line of running text holds at most on a page wider than
 * any iPhone (the iPhone Duo's inner screen held upright), so a line does not run across it
 * (layouts.md "広い画面").
 */
export const readableChars = 36

/**
 * The widest a column of running text grows on this screen: about readableChars of body text on
 * a page wider than any iPhone, or no limit on an iPhone-wide page.
 * @returns Width in points, or undefined for no limit.
 */
export function useReadableWidth(): number | undefined {
  const screen = useScreen()
  const { textSize } = useTheme()
  if (
    contentWidth(screen) <= compactMaxWidth ||
    screen.fold?.axis === 'vertical'
  )
    return undefined
  const body = textStyles.body
  return Math.round(readableChars * body.size * tokenScale(body, textSize))
}
