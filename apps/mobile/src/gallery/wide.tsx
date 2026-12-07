import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { Sample } from '../components/Sample'
import { InsertedSheet, Spread } from '../components/Spread'
import {
  sampleDayLabel,
  sampleKindPage,
  sampleKindPageLabel,
} from '../mock/sample'
import {
  selectDays,
  selectKindPage,
  selectMeal,
  selectSampleMeal,
  selectTaste,
} from '../mock/selectors'
import type { MockState } from '../mock/store'
import { DaysScreen } from '../screens/DaysScreen'
import { KindPageScreen } from '../screens/KindPageScreen'
import { MealScreen } from '../screens/MealScreen'
import { TasteScreen } from '../screens/TasteScreen'
import { SampleKindPage } from '../screens/taste/SampleKindPage'
import type { GalleryEntry } from './types'

/*
 * Spreads the gallery draws on the iPhone Duo opened like a book (direction.md "広い画面"): the
 * tab's list on the left page and what it opened on the right page, with the selection ribbon at
 * that row. When nothing is chosen, the newest (the top of the list) is open, so no page stands
 * empty; when the list has nothing to open yet, the right page shows what will come (a sample
 * drawn faint), never the HINAMI cover, which stands only on the first-run spread.
 */

/** Stands in for navigation in the gallery, so the buttons are drawn. */
function noop(): void {}

/**
 * The newest meal kept.
 * @param s - Mock state.
 * @returns Its id, or undefined with no records.
 */
export function newestMealId(s: MockState): string | undefined {
  return [...s.meals].sort((a, b) => b.at.localeCompare(a.at))[0]?.id
}

/**
 * 食事の詳細 as the right page: no back button (the list is beside it), the meal's 「…」 in the
 * band. Before the first record, the sample meal drawn faint (SampleMealPage).
 * @param s - Mock state.
 * @param mealId - The meal (the newest unless given).
 * @param focusItemId - The item it was opened at.
 * @returns The page.
 */
export function mealPage(
  s: MockState,
  mealId?: string,
  focusItemId?: string,
): ReactNode {
  const id = mealId ?? newestMealId(s)
  const vm = id ? selectMeal(s, id) : undefined
  return vm ? (
    <MealScreen vm={vm} focusItemId={focusItemId} onMore={noop} />
  ) : (
    <SampleMealPage state={s} />
  )
}

/**
 * The right page beside 日々 before the first record: the meal page as it will be, drawn faint
 * with the same sample as the left page (the lunch of the sample day), melting into the paper.
 * It cannot be pressed and VoiceOver reads it as one sample.
 * @returns Page.
 */
function SampleMealPage({ state }: { readonly state: MockState }) {
  const frame = useSafeAreaFrame()
  return (
    <Sample label={sampleDayLabel}>
      <View style={{ height: frame.height }}>
        <MealScreen vm={selectSampleMeal(state)} />
      </View>
    </Sample>
  )
}

/**
 * 日々 with a meal open beside it.
 * @param s - Mock state.
 * @param options - The list to draw (日々 as is unless given) and the meal open.
 * @returns The spread.
 */
export function daysSpread(
  s: MockState,
  options: {
    readonly days?: ReactNode
    readonly mealId?: string
    readonly focusItemId?: string
  } = {},
): ReactNode {
  return (
    <Spread
      left={options.days ?? <DaysScreen vm={selectDays(s)} />}
      right={mealPage(s, options.mealId, options.focusItemId)}
      selected={options.mealId ?? newestMealId(s)}
    />
  )
}

/**
 * 種類のページ as the right page: the 「…」 in the band. The first kind on the shelf unless given;
 * before any kind has a page, the sample shelf's first book opened, drawn faint.
 * @param s - Mock state.
 * @param kindId - The kind.
 * @returns The page.
 */
export function kindPage(s: MockState, kindId?: string): ReactNode {
  const id = kindId ?? selectTaste(s).kinds[0]?.kindId
  return id ? (
    <KindPageScreen vm={selectKindPage(s, id)} onMore={noop} />
  ) : (
    <SampleKindPage vm={sampleKindPage} label={sampleKindPageLabel} />
  )
}

/**
 * 好み with a kind's page open beside it.
 * @param s - Mock state.
 * @param options - The kind open (the first on the shelf unless given; its book gets the
 *   ribbon), the page (that kind's page unless given) and the shelf (好み as is unless given).
 * @returns The spread.
 */
export function tasteSpread(
  s: MockState,
  options: {
    readonly kindId?: string
    readonly page?: ReactNode
    readonly taste?: ReactNode
  } = {},
): ReactNode {
  const kindId = options.kindId ?? selectTaste(s).kinds[0]?.kindId
  return (
    <Spread
      left={options.taste ?? <TasteScreen vm={selectTaste(s)} />}
      right={options.page ?? kindPage(s, kindId)}
      selected={kindId}
    />
  )
}

/**
 * An entry whose screen, on an iPhone, is pushed from a list: on the book it is the right page
 * with that list on the left page. Its back button goes (the right page of a spread has none).
 * @param entry - The entry; its screen becomes the right page as it is.
 * @param list - The list it was opened from.
 * @returns The entry with its spread.
 */
export function besideList(
  entry: GalleryEntry,
  list: (s: MockState) => ReactNode,
  selected?: string,
): GalleryEntry {
  return {
    ...entry,
    wide: (s) => (
      <Spread left={list(s)} right={entry.render(s)} selected={selected} />
    ),
  }
}

/**
 * A sheet on a spread: laid on the right page as an inserted paper beside the left page, with
 * its × in the side band (InsertedSheet). Give the sheet's content without its own ×.
 * @param left - The left page, as it was when the sheet opened.
 * @param sheet - The sheet's content.
 * @param options - What the left page has open (its ribbon), and whether the strip stays at the
 *   bottom (the bars are drawn: a sheet over a tab).
 * @returns The spread.
 */
export function sheetBeside(
  left: ReactNode,
  sheet: ReactNode,
  options: { readonly selected?: string; readonly withChrome?: boolean } = {},
): ReactNode {
  return (
    <Spread
      left={left}
      selected={options.selected}
      right={
        <InsertedSheet onClose={noop} withChrome={options.withChrome}>
          {sheet}
        </InsertedSheet>
      }
    />
  )
}
