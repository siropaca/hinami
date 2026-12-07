import { screenMargin } from '@hinami/design'
import { createContext, useContext } from 'react'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/*
 * The selection ribbon (しおりの紐, a design name never shown on screen): on the left page of a
 * spread, what the right page has open (a meal, a kind's book, a friend, a result, a settings
 * row, a mark) gets a thin ink cord hanging at the fold-side end of its row, the way a bookmark's
 * ribbon lies by the binding (direction.md "広い画面"). Ink, never gold (gold is kept for what
 * is precious). When the right page changes, the cord shows which row it was opened from.
 * On an iPhone nothing is selected, so nothing is drawn.
 */

/**
 * The id the left page of a spread has open on the right page. Set by Spread for its left page
 * only, so lists elsewhere never draw a ribbon.
 */
export const SpreadSelectionContext = createContext<string | undefined>(
  undefined,
)

/**
 * Whether this row, book or tile is the one open on the right page.
 * @param id - Its id (the meal, the kind, the friend, the settings row ...).
 * @returns True on the left page of a spread when it is open beside it.
 */
export function useSpreadSelected(id: string | undefined): boolean {
  const selected = useContext(SpreadSelectionContext)
  return id !== undefined && selected === id
}

/**
 * What VoiceOver reads after the selected row's own name: 選択中 (read as the value, so the
 * row keeps its label and only the selected one says it).
 * @param selected - Whether the row is open on the right page.
 * @returns Props to spread on the row's pressable.
 */
export function selectedA11y(selected: boolean): {
  readonly accessibilityValue?: { readonly text: string }
} {
  return selected ? { accessibilityValue: { text: '選択中' } } : {}
}

/** Width of the cord. */
const cordWidth = 3

/** How far the cord stands in from the page's edge at the binding. */
const cordFromBinding = 7

/** How far the cord hangs past the row's bottom, ending in a swallowtail. */
const cordTail = 10

/** Depth of the swallowtail cut at the cord's end. */
const notch = 3

/**
 * The cord itself, drawn over a selected row: from just above the row to a little below it, at
 * the fold-side end, in the page margin by the binding. Place it as the last child of the row's
 * outer view; it takes no touches and VoiceOver skips it (the row says 選択中).
 * @returns Cord, or nothing when not selected.
 */
export function SelectionRibbon({
  selected,
  edge = screenMargin,
  rise = 4,
}: {
  /** Whether the row is open on the right page. */
  readonly selected: boolean
  /**
   * From the row's right end to the page's edge at the binding (the page margin unless the row
   * is inset further, as in a card).
   */
  readonly edge?: number
  /** How far above the row the cord starts. */
  readonly rise?: number
}) {
  const { colors } = useTheme()
  if (!selected) return null
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: -rise,
        bottom: -cordTail,
        right: -(edge - cordFromBinding),
        width: cordWidth,
      }}
    >
      <View style={{ flex: 1, backgroundColor: colors.ink }} />
      <Svg
        width={cordWidth}
        height={notch + 1}
        viewBox={`0 0 ${cordWidth} ${notch + 1}`}
        aria-hidden
      >
        <Path
          d={`M0 0H${cordWidth}V${notch + 1}L${cordWidth / 2} 1L0 ${notch + 1}Z`}
          fill={colors.ink}
        />
      </Svg>
    </View>
  )
}
