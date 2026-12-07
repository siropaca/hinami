import { createContext, useContext } from 'react'

/**
 * The widest page the compact (iPhone) layout is drawn on: the iPhone Duo's closed outer screen
 * (ADR-0005). A page wider than this (the Duo's open inner screen held upright) widens by rules:
 * grids of prints add columns and running text stops at a readable measure.
 */
export const compactMaxWidth = 466

/**
 * About how many Japanese characters a line of running text holds at most on a wide page, so a
 * line does not run across 669pt (direction.md "広い画面").
 */
export const readableChars = 36

/**
 * Whether running text on this page stops at the readable measure. Set where a page's width is
 * decided (the device frame, a spread, a sheet), true only on a page wider than compactMaxWidth,
 * so the iPhone layouts and the gallery's own words are never touched.
 */
export const ReadableMeasureContext = createContext(false)

/**
 * The widest a row of answers (the four feeling stamps) or a full-width button grows on a page
 * wider than any iPhone (direction.md "広い画面"): over the 629pt of the iPhone Duo held upright,
 * each stamp stretched to about 150pt and its proportions broke, and 送る ran 630pt.
 */
export const controlMaxWidth = 480

/**
 * How wide a row of answers or a full-width button may grow on this page.
 * @returns controlMaxWidth on a page wider than any iPhone, otherwise undefined (no limit).
 */
export function useControlMaxWidth(): number | undefined {
  return useContext(ReadableMeasureContext) ? controlMaxWidth : undefined
}
