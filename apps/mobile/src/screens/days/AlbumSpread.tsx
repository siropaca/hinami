import type { ReactNode } from 'react'
import { useState } from 'react'
import { View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { FadeIn } from '../../components/Motion'
import { NavBar, useNavBarSpace } from '../../components/NavBar'
import { useFold, useSideBand } from '../../components/PhoneFrame'
import { bottomEdge } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { useSpace, useTheme } from '../../theme/theme'
import { AlbumPage, type AlbumPageHandlers } from './AlbumPages'
import { AlbumScreen } from './AlbumScreen'
import {
  type AlbumTurnStyle,
  albumPageLabel,
  curlFolioInset,
  curlTouch,
  nextLabel,
  PageCurl,
  PageEdges,
} from './AlbumTurn'
import type { AlbumVM } from './types'

/**
 * The spread a page lies in: the cover lies alone, then the pages go two by two (1 and 2, 3 and
 * 4, ...), as in a real book.
 * @param page - Page index (0 is the cover).
 * @returns Spread index.
 */
export function spreadOf(page: number): number {
  return page <= 0 ? 0 : Math.ceil(page / 2)
}

/**
 * The pages of a spread: the cover alone on the right page, then an odd page on the left and the
 * next page on the right.
 * @param spread - Spread index.
 * @param count - Pages in the album, the cover included.
 * @returns Page indexes on the left and the right (undefined where the desk shows).
 */
export function spreadPages(
  spread: number,
  count: number,
): { readonly left?: number; readonly right?: number } {
  if (spread <= 0) return { right: 0 }
  const left = spread * 2 - 1
  const right = spread * 2
  return {
    left: left < count ? left : undefined,
    right: right < count ? right : undefined,
  }
}

/** Props of AlbumSpread. */
export interface AlbumSpreadProps extends AlbumPageHandlers {
  readonly vm: AlbumVM
  /** Page to open at (0 is the cover): the spread that holds it opens. */
  readonly initialPage?: number
  readonly onClose?: () => void
  /**
   * How the pages are turned (the round glass buttons under the pages unless given; split keeps
   * them too). corner: each page's outer bottom corner curls, 前のページ on the left page and
   * 次のページ on the right, the pages reach the bottom edge, and the pages read and the pages
   * left show as paper edges at the book's outer edges. Nothing is put on the binding.
   */
  readonly turn?: AlbumTurnStyle
  /** The album opens for the first time: with the corners, the cover's curl lifts once. */
  readonly firstOpen?: boolean
}

/** Height of the row of turning buttons under the pages. */
const turnRow = 56

/**
 * 季節と年のアルバム on a screen opened like a book (iPhone Duo, open): the album lies open on the
 * desk with a page on either side of the fold, and the fold is its binding, with a gutter's soft
 * shadow. The two pages are the same size and meet at the binding. Closed, the cover lies alone on
 * the right page; the pages then turn two at a time. 前のページ is under (or, with the corners, at
 * the outer bottom corner of) the left page and 次のページ the right page, where a hand turns
 * them. The turning motion of a spread is not designed yet: the spreads change in place. On any
 * other screen it is the one-page AlbumScreen.
 */
export function AlbumSpread(props: AlbumSpreadProps) {
  const fold = useFold()
  if (fold?.axis !== 'vertical') return <AlbumScreen {...props} />
  return <OpenAlbum {...props} foldStart={fold.start} foldWidth={fold.width} />
}

/**
 * The album open across the fold (see AlbumSpread).
 * @returns The spread on the desk.
 */
function OpenAlbum({
  vm,
  initialPage = 0,
  onClose,
  foldStart,
  foldWidth,
  turn = 'glass',
  firstOpen,
  ...handlers
}: AlbumSpreadProps & {
  readonly foldStart: number
  readonly foldWidth: number
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const navBarHeight = useNavBarSpace()
  const n = vm.pages.length
  const lastSpread = spreadOf(n - 1)
  const [spread, setSpread] = useState(
    Math.min(spreadOf(initialPage), lastSpread),
  )
  const { left, right } = spreadPages(spread, n)
  const leftPage = left === undefined ? undefined : vm.pages[left]
  const rightPage = right === undefined ? undefined : vm.pages[right]
  const top = insets.top + navBarHeight + s('space2')
  const edge = bottomEdge(insets.bottom)
  const corner = turn === 'corner'
  const bottom = corner ? edge : edge + turnRow + s('space3')
  const height = frame.height - top - bottom
  const end = band ? band.left : frame.width
  const rightX = foldStart + foldWidth
  // Both pages are as wide as the narrower side allows, so the book is even about its binding.
  const width = Math.min(foldStart - s('space3'), end - rightX - s('space3'))
  const shown = [left, right].filter((p): p is number => p !== undefined)
  const canBack = leftPage !== undefined
  const canOn = rightPage !== undefined && spread < lastSpread
  // With the corners, the turns are also actions of the spread itself. In SwiftUI, also give it
  // .accessibilityScrollAction, so VoiceOver's three-finger swipe turns it as well.
  const actions = corner
    ? [
        ...(canBack ? [{ name: 'previous', label: '前のページ' }] : []),
        ...(canOn ? [{ name: 'next', label: nextLabel(spread) }] : []),
      ]
    : undefined
  return (
    <View
      accessibilityLabel={albumPageLabel(vm, shown)}
      accessibilityActions={actions}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'previous') setSpread(spread - 1)
        if (e.nativeEvent.actionName === 'next') setSpread(spread + 1)
      }}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <Spread
        binding={leftPage && rightPage ? { top, bottom } : undefined}
        left={
          <LeafSlot
            key={`l-${spread}`}
            align="end"
            top={top}
            width={width}
            height={height}
            edge={edge}
            under={
              corner && left !== undefined ? (
                <PageEdges side="left" count={left} />
              ) : undefined
            }
            corner={
              corner && canBack ? (
                <PageCurl
                  at="left"
                  label="前のページ"
                  onPress={() => setSpread(spread - 1)}
                />
              ) : undefined
            }
            turn={
              corner || leftPage === undefined ? undefined : (
                <GlassIconButton
                  icon="back"
                  label="前のページ"
                  size={40}
                  onPress={() => setSpread(spread - 1)}
                />
              )
            }
          >
            {leftPage === undefined || left === undefined ? null : (
              <AlbumPage
                page={leftPage}
                albumTitle={vm.title}
                folio={left}
                width={width}
                height={height}
                side="verso"
                footClear={corner ? curlTouch : undefined}
                folioInset={corner ? curlFolioInset : undefined}
                {...handlers}
              />
            )}
          </LeafSlot>
        }
        right={
          <LeafSlot
            key={`r-${spread}`}
            align="start"
            top={top}
            width={width}
            height={height}
            edge={edge}
            under={
              corner && right !== undefined ? (
                <PageEdges
                  side="right"
                  count={n - 1 - right}
                  end={right === n - 1}
                />
              ) : undefined
            }
            corner={
              corner && canOn ? (
                <PageCurl
                  at="right"
                  label={nextLabel(spread)}
                  onCloth={rightPage?.type === 'cover'}
                  lift={firstOpen && rightPage?.type === 'cover'}
                  onPress={() => setSpread(spread + 1)}
                />
              ) : undefined
            }
            turn={
              corner || rightPage === undefined ? undefined : (
                <View style={{ opacity: spread === lastSpread ? 0.35 : 1 }}>
                  <GlassIconButton
                    icon="forward"
                    label={spread === 0 ? 'アルバムを開く' : '次のページ'}
                    size={40}
                    onPress={
                      spread === lastSpread
                        ? undefined
                        : () => setSpread(spread + 1)
                    }
                  />
                </View>
              )
            }
          >
            {rightPage === undefined || right === undefined ? null : (
              <AlbumPage
                page={rightPage}
                albumTitle={vm.title}
                folio={right}
                width={width}
                height={height}
                footClear={corner ? curlTouch : undefined}
                folioInset={corner ? curlFolioInset : undefined}
                {...handlers}
              />
            )}
          </LeafSlot>
        }
      />
      <NavBar onClose={onClose} />
    </View>
  )
}

/**
 * One side of the open album: the leaf against the binding, and its turning button under it (or
 * its curling corner on it, and the edges of the pages under it).
 * @returns The page's side of the book.
 */
function LeafSlot({
  align,
  top,
  width,
  height,
  edge,
  turn,
  under,
  corner,
  children,
}: {
  /** start: the leaf at the page's left edge (the right page); end: at its right edge. */
  readonly align: 'start' | 'end'
  readonly top: number
  readonly width: number
  readonly height: number
  readonly edge: number
  readonly turn?: ReactNode
  /** Drawn under the leaf, in a box the size of the leaf (the edges of the pages under it). */
  readonly under?: ReactNode
  /** A curling corner drawn on the leaf (placed in a box the size of the leaf). */
  readonly corner?: ReactNode
  readonly children: ReactNode
}) {
  const s = useSpace()
  const page = useSafeAreaFrame()
  const x = align === 'end' ? page.width - width : 0
  return (
    <View style={{ flex: 1 }}>
      {children ? (
        <FadeIn style={{ position: 'absolute', left: x, top, width, height }}>
          {under}
          {children}
          {corner}
        </FadeIn>
      ) : null}
      {turn ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: x,
            width,
            bottom: edge + s('space1'),
            height: turnRow,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Glass
            style={{
              height: 48,
              borderRadius: 24,
              paddingHorizontal: 4,
              justifyContent: 'center',
            }}
          >
            {turn}
          </Glass>
        </View>
      ) : null}
    </View>
  )
}
