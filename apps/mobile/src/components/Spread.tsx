import { type ReactNode, useId, useState } from 'react'
import { View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useSpace, useTheme } from '../theme/theme'
import { SymbolMark, Tagline, tagline, Wordmark } from './Logo'
import { NavBar, useNavBarSpace } from './NavBar'
import { PageContext, type SideBand, useFold, useSideBand } from './PhoneFrame'
import { SpreadSelectionContext } from './Ribbon'
import { useChromeBottomSpace } from './TabBarStandIn'

/** Where a book's binding is drawn on the fold, from the top and the bottom of the screen. */
export interface BindingSpan {
  readonly top: number
  readonly bottom: number
}

/** Props of Spread. */
export interface SpreadProps {
  /** The left page: the tab's top screen (a list). */
  readonly left: ReactNode
  /** The right page: what the left page opened. */
  readonly right: ReactNode
  /**
   * Draw a book's binding on the fold between these heights: the paper runs across it with the
   * soft shadow of a gutter. Only the album, a real book, has one; otherwise the fold is left as
   * plain paper.
   */
  readonly binding?: BindingSpan
  /**
   * The page in front where what the pages draw past their edges overlaps: the right page (an
   * alert over the whole screen) unless the left page reaches across (検索: the field at the top
   * right of the content area, the keyboard across it).
   */
  readonly front?: 'left' | 'right'
  /**
   * What the left page has open on the right page (a meal, a kind, a friend, a row's id): it
   * draws the selection ribbon at that row (SelectionRibbon).
   */
  readonly selected?: string
}

/**
 * A spread: the screen opened like a book (iPhone Duo, open inner screen), two pages on either
 * side of the fold, as an album lies open. Each page is laid out as a screen of its own (its own
 * width, safe area and side band), so the iPhone screens are drawn on it as they are. Nothing is
 * placed on the fold: it is the binding. The strip, which the OS draws across the whole content
 * area, crosses both pages, so both leave room for it; the right page's buttons follow the left
 * page's in the band, without a back button (the list it came from is the left page). On a screen
 * without a vertical fold only the left page is drawn.
 */
export function Spread({
  left,
  right,
  binding,
  front = 'right',
  selected,
}: SpreadProps) {
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const fold = useFold()
  const [leftButtons, setLeftButtons] = useState(0)
  if (fold?.axis !== 'vertical') return <>{left}</>
  const end = band ? band.left : frame.width
  const rightX = fold.start + fold.width
  const pages: ReadonlyArray<{
    readonly key: 'left' | 'right'
    readonly x: number
    readonly width: number
    readonly band?: SideBand
    readonly children: ReactNode
  }> = [
    {
      key: 'left',
      x: 0,
      width: fold.start,
      band: band && {
        width: band.width,
        pageWidth: fold.start,
        left: band.left,
        content: band.content,
        onButtons: setLeftButtons,
        barRoom: true,
      },
      children: (
        <SpreadSelectionContext.Provider value={selected}>
          {left}
        </SpreadSelectionContext.Provider>
      ),
    },
    {
      key: 'right',
      x: rightX,
      width: end - rightX,
      band: band && {
        width: band.width,
        pageWidth: end - rightX,
        left: band.left - rightX,
        content: {
          left: band.content.left - rightX,
          width: band.content.width,
        },
        buttonsBefore: leftButtons,
        barRoom: true,
        besideList: true,
      },
      children: right,
    },
  ]
  return (
    <View style={{ flex: 1 }}>
      {pages.map((p) => (
        <View
          key={p.key}
          style={{
            position: 'absolute',
            top: 0,
            left: p.x,
            width: p.width,
            height: frame.height,
            // What the page in front draws past its edge shows over the other page.
            zIndex: p.key === front ? 1 : 0,
          }}
        >
          <PageContext
            layout={{
              x: p.x,
              width: p.width,
              height: frame.height,
              top: insets.top,
              bottom: insets.bottom,
              band: p.band,
            }}
          >
            {p.children}
          </PageContext>
        </View>
      ))}
      {binding ? (
        <Gutter
          left={fold.start}
          width={fold.width}
          top={binding.top}
          bottom={binding.bottom}
        />
      ) : null}
    </View>
  )
}

/** How far the gutter's shadow reaches onto each page, past the fold. */
const gutterReach = 18

/** How dark the gutter is at the binding. */
const gutterDepth = 0.16

/**
 * A book's gutter on the fold: the paper running across it, darkening softly toward the binding
 * and fading out a little way onto each page. Decoration only.
 * @returns Overlay that takes no touches.
 */
function Gutter({
  left,
  width,
  top,
  bottom,
}: {
  readonly left: number
  readonly width: number
  readonly top: number
  readonly bottom: number
}) {
  const { colors } = useTheme()
  const id = `gutter-${useId().replace(/:/g, '')}`
  const total = width + gutterReach * 2
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        left: left - gutterReach,
        width: total,
        top,
        bottom,
        zIndex: 2,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: gutterReach,
          width,
          top: 0,
          bottom: 0,
          backgroundColor: colors.paper,
        }}
      />
      <Svg width="100%" height="100%" aria-hidden>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000" stopOpacity={0} />
            <Stop
              offset="0.38"
              stopColor="#000"
              stopOpacity={gutterDepth * 0.4}
            />
            <Stop offset="0.5" stopColor="#000" stopOpacity={gutterDepth} />
            <Stop
              offset="0.62"
              stopColor="#000"
              stopOpacity={gutterDepth * 0.4}
            />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}

/**
 * The HINAMI cover set as a frontispiece (扉): the symbol, the wordmark and the tagline in the
 * middle of a blank page. The frontispiece belongs only to the first spread (direction.md
 * "広い画面"), which draws its own with the symbol drawing itself (WelcomeFrontispiece); this one
 * still stands on the right page of 暦 and 地図 when there is nothing to open yet.
 */
export function Frontispiece() {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`ひなみ、${tagline}`}
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        alignItems: 'center',
        justifyContent: 'center',
        gap: s('space4'),
      }}
    >
      <SymbolMark size={72} />
      <Wordmark height={26} />
      <Tagline spacing={3} />
    </View>
  )
}

/**
 * What a sheet holds on an iPhone (その日の記録, その場所の食事, 段ごとの枠), drawn as the right page
 * of a spread instead: the page keeps the room of the navigation row at its top, so its heading
 * sits with the left page's.
 */
export function SheetPage({ children }: { readonly children: ReactNode }) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top + navSpace,
        backgroundColor: colors.paper,
      }}
    >
      {children}
    </View>
  )
}

/** How far below the top of the right page the inserted paper's edge lies. */
const insertTop = 14

/**
 * A sheet on a spread: it does not float over the fold but is laid on the right page as a paper
 * inserted between the pages (direction.md "広い画面"), holding the iPhone sheet's content as it
 * is. Its × goes to the side band, after the left page's buttons; the left page stays as it was,
 * so what was chosen there stays in view and can still be pressed. SwiftUI's inspector takes this
 * form (a column on a wide screen, a sheet on a narrow one). The paper's top edge lies a little
 * below the page's, with a soft shadow, so it reads as laid on the page, not as the page itself.
 * Only the OS's alerts float in the middle of the screen.
 */
export function InsertedSheet({
  children,
  onClose,
  withChrome = false,
}: {
  readonly children: ReactNode
  /** Closes the sheet: × in the side band (the sheet's own × is left out). */
  readonly onClose?: () => void
  /** Leave room at the bottom for the strip, which the OS keeps across both pages. */
  readonly withChrome?: boolean
}) {
  const { colors, appearance } = useTheme()
  const insets = useSafeAreaInsets()
  const chromeSpace = useChromeBottomSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        style={{
          position: 'absolute',
          top: insets.top + insertTop,
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: withChrome ? chromeSpace : insets.bottom,
          backgroundColor: colors.paper,
          borderTopWidth: 1,
          borderTopColor: colors.rule,
          boxShadow:
            appearance === 'light'
              ? '0 -6px 18px rgba(22,19,15,0.10)'
              : '0 -6px 18px rgba(0,0,0,0.45)',
        }}
      >
        {children}
      </View>
      <NavBar onClose={onClose} />
    </View>
  )
}
