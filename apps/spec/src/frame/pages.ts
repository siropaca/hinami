import { contentWidth, type ScreenLayout, type Span } from './screen'

/**
 * The left and the right page of the iPhone Duo opened like a book (layouts.md "本の形"): the
 * left from the screen's edge to the fold, the right from the fold to the side band.
 * @param screen - The screen.
 * @returns Both pages, or undefined on a screen that is not a book.
 */
export function bookPages(
  screen: ScreenLayout,
): { readonly left: Span; readonly right: Span } | undefined {
  const fold = screen.fold
  if (fold?.axis !== 'vertical') return undefined
  const rightStart = fold.start + fold.width
  return {
    left: { left: 0, width: fold.start },
    right: { left: rightStart, width: contentWidth(screen) - rightStart },
  }
}
