import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { SheetFrame } from '../components/Sheet'
import { Frontispiece, Spread } from '../components/Spread'
import {
  selectDays,
  selectKindPage,
  selectMeal,
  selectTaste,
} from '../mock/selectors'
import type { MockState } from '../mock/store'
import { DaysScreen } from '../screens/DaysScreen'
import { KindPageScreen } from '../screens/KindPageScreen'
import { MealScreen } from '../screens/MealScreen'
import { TasteScreen } from '../screens/TasteScreen'
import type { GalleryEntry } from './types'

/*
 * Spreads the gallery draws on the iPhone Duo opened like a book (direction.md "広い画面"): the
 * tab's list on the left page and what it opened on the right page. When nothing is chosen, the
 * newest (the top of the list) is open, so no page stands empty; when the list has nothing to
 * open yet, the right page is the HINAMI cover.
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
 * band. The cover when there is no meal.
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
    <Frontispiece />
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
      right={
        s.meals.length > 0 ? (
          mealPage(s, options.mealId, options.focusItemId)
        ) : (
          <Frontispiece />
        )
      }
    />
  )
}

/**
 * 種類のページ as the right page: the 「…」 in the band. The first kind on the shelf unless given;
 * the cover when there is no kind yet.
 * @param s - Mock state.
 * @param kindId - The kind.
 * @returns The page.
 */
export function kindPage(s: MockState, kindId?: string): ReactNode {
  const id = kindId ?? selectTaste(s).kinds[0]?.kindId
  return id ? (
    <KindPageScreen vm={selectKindPage(s, id)} onMore={noop} />
  ) : (
    <Frontispiece />
  )
}

/**
 * 好み with a kind's page open beside it.
 * @param s - Mock state.
 * @param options - The page (the first on the shelf unless given) and the shelf (好み as is
 *   unless given).
 * @returns The spread.
 */
export function tasteSpread(
  s: MockState,
  options: { readonly page?: ReactNode; readonly taste?: ReactNode } = {},
): ReactNode {
  return (
    <Spread
      left={options.taste ?? <TasteScreen vm={selectTaste(s)} />}
      right={options.page ?? kindPage(s)}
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
): GalleryEntry {
  return {
    ...entry,
    wide: (s) => <Spread left={list(s)} right={entry.render(s)} />,
  }
}

/**
 * A page that stands alone on an iPhone (はじめて, QR, 名前を決める): on the right page, with
 * the HINAMI cover on the left page as a frontispiece.
 * @param page - The page.
 * @returns The spread.
 */
export function coverSpread(page: ReactNode): ReactNode {
  return <Spread left={<Frontispiece />} right={page} />
}

/**
 * A sheet over a spread: the OS floats it in the middle at an iPhone's width (SheetFrame does
 * on a wide screen).
 * @param spread - What lies behind.
 * @param detent - The sheet's height on an iPhone.
 * @param sheet - The sheet's content.
 * @returns The spread with the sheet.
 */
export function sheetOver(
  spread: ReactNode,
  detent: number,
  sheet: ReactNode,
): ReactNode {
  return (
    <View style={{ flex: 1 }}>
      {spread}
      <View style={StyleSheet.absoluteFill}>
        <SheetFrame detent={detent}>{sheet}</SheetFrame>
      </View>
    </View>
  )
}
