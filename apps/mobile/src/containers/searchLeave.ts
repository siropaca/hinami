import { createContext, useContext } from 'react'
import type { BackTab } from '../screens/search/SearchField'

/**
 * How the search tab is left on web: the folded tab button at the left of the field shows the tab
 * that was open before 検索 and goes back to it as it was left, as iOS 26 does (the OS draws that
 * button on iOS).
 */
export interface SearchLeave {
  /** The tab the button shows and returns to. */
  readonly backTab: BackTab
  /** Goes back to that tab, on the page it was left on. */
  readonly leave: () => void
}

/** Given by the web tab layout; absent on iOS, where the OS draws the button. */
export const SearchLeaveContext = createContext<SearchLeave | undefined>(
  undefined,
)

/**
 * How the search tab is left (see SearchLeave).
 * @returns The tab to return to and how, or undefined where the OS handles it.
 */
export function useSearchLeave(): SearchLeave | undefined {
  return useContext(SearchLeaveContext)
}
