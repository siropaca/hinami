import { paletteFor, quietMotion, radius, withAlpha } from '@hinami/design'
import { useEffect, useId, useRef } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import Svg, {
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { AlbumVM } from './types'

/**
 * How the album's pages are turned besides swiping (the design options of アルバムのめくり方).
 * - glass: the glass capsule under the page with ‹ ›, naming only the ends (表紙, あとがき).
 * - corner: no bar; the page reaches the bottom edge, its fore-edge corner curls up to show the
 *   next page (次のページ), the pages left and the pages read show as paper edges at its sides,
 *   and the strip of margin and binding at the left turns back (前のページ).
 * - split: two round glass buttons under the page, 前のページ at the left and 次のページ at the
 *   right, each shown only where there is a page to turn to.
 */
export type AlbumTurnStyle = 'glass' | 'corner' | 'split'

/** The curl's touch area: a square at the page's corner. The page's words keep clear of it. */
export const curlTouch = 48

/** Leg of the curl along the page's bottom and its fore-edge. */
const curlLeg = 32

/** Where the curl's tip reaches, along the diagonal from the corner, as a share of the leg. */
const curlTip = 0.69

/** How far the curl's sides bow in toward the fold, as shares of the leg (u along, v up). */
const curlBow = { u: 0.8, v: 0.27 } as const

/** Width of the soft shadow the curl casts on the next page along the fold. */
const curlShadow = 8

/** The page number's distance from the fore-edge beside a curl: 4pt inside the curl's touch area. */
export const curlFolioInset = curlTouch + 4

/** The first time the album opens, the cover's curl lifts this much, then settles back. */
const curlLift = { scale: 1.35, delayMs: 600, upMs: 300 } as const

/** Width of the strip at the left edge that turns back: the margin and the binding only. */
export const backStripWidth = 44

/** How far each page's edge stands out past the one above it, and how many are drawn at most. */
const edgeStep = 2
const edgeMax = 3

/** How far the ink-cloth back cover stands out past the last page. */
const boardStep = 3

/** Height of the row of glass buttons under the page (glass, split). */
export const buttonRow = 56

/**
 * Pages numbered in an album: all but the cover and the last page (あとがき), which carry no
 * number.
 * @param vm - Album.
 * @returns How many.
 */
function numberedPages(vm: AlbumVM): number {
  return vm.pages.filter((p) => p.type !== 'cover' && p.type !== 'colophon')
    .length
}

/**
 * One page read aloud, by the number printed at its foot: 表紙, あとがき, or the page's title
 * and its number (「久しぶりの再会、2ページ目」).
 * @param vm - Album.
 * @param page - Page index (0 is the cover, which is also how the pages are numbered).
 * @returns The words, and whether the page carries a number.
 */
function pageWords(
  vm: AlbumVM,
  page: number,
): { readonly words: string; readonly numbered: boolean } {
  const p = vm.pages[page]
  if (!p || p.type === 'cover') return { words: '表紙', numbered: false }
  if (p.type === 'colophon') return { words: 'あとがき', numbered: false }
  return { words: `${p.title}、${page}ページ目`, numbered: true }
}

/**
 * The page read aloud as a whole, by the printed numbering (the cover is not counted):
 * 「久しぶりの再会、2ページ目、全7ページ」, 「表紙」, 「あとがき」.
 * @param vm - Album.
 * @param pages - The page indexes in view (one, or the two of a spread).
 * @returns The label.
 */
export function albumPageLabel(vm: AlbumVM, pages: readonly number[]): string {
  const parts = pages.map((p) => pageWords(vm, p))
  const all = parts.map((p) => p.words).join('、')
  return parts.some((p) => p.numbered)
    ? `${all}、全${numberedPages(vm)}ページ`
    : all
}

/**
 * The label of the turn forward from a page: the cover opens the album.
 * @param page - Page index (0 is the cover).
 * @returns 「アルバムを開く」 or 「次のページ」.
 */
export function nextLabel(page: number): string {
  return page === 0 ? 'アルバムを開く' : '次のページ'
}

/** Props of PageCurl. */
export interface PageCurlProps {
  /** The page's bottom corner it curls at (its fore-edge: right on a right page). */
  readonly at: 'left' | 'right'
  readonly label: string
  readonly onPress?: () => void
  /**
   * On the cover's ink cloth: the curl shows the light paper under the cloth (fixed, as the cloth
   * is, in both papers).
   */
  readonly onCloth?: boolean
  /** Lift once on mount and settle back (the first time the album opens). Never with Reduce Motion. */
  readonly lift?: boolean
}

/**
 * Bends a point of the curl (u from the fore-edge, v from the bottom) into the drawing's box.
 * @param u - Distance from the fore-edge.
 * @param v - Distance from the bottom edge.
 * @returns "x y" in the box.
 */
function pt(u: number, v: number): string {
  return `${curlTouch - u} ${curlTouch - v}`
}

/**
 * The curl's outline: from the fold on the bottom edge, its side bowing in to the tip, back down
 * the other side to the fold on the fore-edge, and along the fold.
 * @param d - Shift toward the page's inside (for the shadow under it).
 * @returns SVG path.
 */
function curlPath(d = 0): string {
  const l = curlLeg
  const t = l * curlTip + d
  return [
    `M${pt(l + d, 0)}`,
    `Q${pt(l * curlBow.u + d, l * curlBow.v + d)} ${pt(t, t)}`,
    `Q${pt(l * curlBow.v + d, l * curlBow.u + d)} ${pt(0, l + d)}`,
    'Z',
  ].join(' ')
}

/**
 * A page's corner curling up and back, as a reader lifts it to turn the page: under it the next
 * page's paper shows, with the soft shadow of the curl; the curl shows the back of the paper (the
 * surface's color), and its fold is a fine line in the secondary ink (the ink with Increase
 * Contrast) that keeps 3:1 against the paper. On the cover it shows the light paper under the
 * cloth. It is a real button the size of its touch area, so Switch Control and Voice Control reach
 * it. Place it in a box the size of the page; at the left it is drawn mirrored.
 */
export function PageCurl({ at, label, onPress, onCloth, lift }: PageCurlProps) {
  const { colors, appearance, highContrast, reduceMotion } = useTheme()
  const kinari = paletteFor('light', highContrast)
  // Unique per curl: the gallery draws both papers in one document.
  const id = `curl-${useId().replace(/[^\w-]/g, '')}`
  const raised = useRef(new Animated.Value(0)).current
  const animate = lift === true && !reduceMotion
  // biome-ignore lint/correctness/useExhaustiveDependencies: lifts once on mount
  useEffect(() => {
    if (!animate) return
    Animated.sequence([
      Animated.delay(curlLift.delayMs),
      Animated.timing(raised, {
        toValue: 1,
        duration: curlLift.upMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(raised, {
        toValue: 0,
        duration: quietMotion.enterMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start()
  }, [])
  const scale = raised.interpolate({
    inputRange: [0, 1],
    outputRange: [1, curlLift.scale],
  })
  const b = curlTouch
  const l = curlLeg
  const r = radius.radiusPhoto
  const dark = appearance === 'dark'
  const back = onCloth ? kinari.paper : colors.surface
  // The fold is drawn on the curl's back: on the cover that is the light paper, so its ink is the
  // light paper's (5:1 against the back; 3.2:1 against the dark page under it in dark paper).
  const foldInk = onCloth ? kinari : colors
  const fold = highContrast ? foldInk.ink : foldInk.inkSecondary
  const shade = dark ? 0.45 : 0.16
  const mid = b - l / 2
  const reach = mid + curlShadow / Math.SQRT2
  const tip = b - l * curlTip
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        position: 'absolute',
        bottom: 0,
        [at]: 0,
        width: b,
        height: b,
      }}
    >
      <View
        pointerEvents="none"
        style={{ transform: at === 'left' ? [{ scaleX: -1 }] : [] }}
      >
        <Animated.View
          style={{
            width: b,
            height: b,
            transformOrigin: 'bottom right',
            transform: [{ scale }],
          }}
        >
          <Svg width={b} height={b} aria-hidden>
            <Defs>
              <LinearGradient
                id={`${id}-shade`}
                gradientUnits="userSpaceOnUse"
                x1={mid}
                y1={mid}
                x2={reach}
                y2={reach}
              >
                <Stop offset="0" stopColor="#000" stopOpacity={shade} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </LinearGradient>
              <LinearGradient
                id={`${id}-round`}
                gradientUnits="userSpaceOnUse"
                x1={mid}
                y1={mid}
                x2={tip}
                y2={tip}
              >
                <Stop offset="0" stopColor="#000" stopOpacity={0} />
                <Stop
                  offset="1"
                  stopColor="#000"
                  stopOpacity={dark ? 0.2 : 0.07}
                />
              </LinearGradient>
            </Defs>
            {/* The next page, uncovered by the curl, in its shadow. */}
            <Path
              d={`M${b - l} ${b} L${b - r} ${b} Q${b} ${b} ${b} ${b - r} L${b} ${b - l} Z`}
              fill={colors.paper}
            />
            <Path
              d={`M${b - l} ${b} L${b - r} ${b} Q${b} ${b} ${b} ${b - r} L${b} ${b - l} Z`}
              fill={`url(#${id}-shade)`}
            />
            {/* The soft shadow under the curl, on the page it rises from. */}
            <G opacity={dark ? 0.5 : 0.1}>
              <Path d={curlPath(1.5)} fill="#000" />
            </G>
            <G opacity={dark ? 0.35 : 0.06}>
              <Path d={curlPath(3)} fill="#000" />
            </G>
            {/* The back of the paper, rounding away toward the tip. */}
            <Path d={curlPath()} fill={back} />
            <Path d={curlPath()} fill={`url(#${id}-round)`} />
            <Line
              x1={b - l}
              y1={b}
              x2={b}
              y2={b - l}
              stroke={fold}
              strokeWidth={0.75}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>
    </Pressable>
  )
}

/** Props of PageEdges. */
export interface PageEdgesProps {
  /** The page's outer edge they stand out at. */
  readonly side: 'left' | 'right'
  /** Pages under this one on that side (drawn up to edgeMax). */
  readonly count: number
  /** No page is left: the ink-cloth back cover's edge shows instead, to say the book ends here. */
  readonly end?: boolean
}

/**
 * The thickness of the book at a page's outer edge: one thin paper edge for each page under it
 * on that side (up to three, each standing out 2pt past the one above), so how much is left (or
 * read) shows without numbers. At the end, the edge of the ink-cloth back cover. Place it in a box
 * the size of the page, under the page. Decoration only; hidden from screen readers.
 */
export function PageEdges({ side, count, end }: PageEdgesProps) {
  const { colors, highContrast } = useTheme()
  const cloth = paletteFor('dark', highContrast)
  const line = withAlpha(colors.inkSecondary, highContrast ? 0.7 : 0.4)
  const shown = Math.min(edgeMax, Math.max(0, count))
  const sheets = Array.from({ length: shown }, (_, i) => shown - i)
  // Each edge is a hairline at the sheet's outer side.
  const rim =
    side === 'right' ? { borderRightWidth: 0.75 } : { borderLeftWidth: 0.75 }
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
    >
      {end ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: side === 'right' ? boardStep : -boardStep,
            right: side === 'right' ? -boardStep : boardStep,
            backgroundColor: cloth.paper,
            borderRadius: radius.radiusPhoto,
            ...rim,
            borderColor: withAlpha(cloth.ink, 0.22),
          }}
        >
          {/* The last page's own edge, so on the dark paper (the same ink as the cloth) the
              board still reads as a band of its own. */}
          <View
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              width: 0.75,
              ...(side === 'right'
                ? { right: boardStep - 1.5 }
                : { left: boardStep - 1.5 }),
              backgroundColor: line,
            }}
          />
        </View>
      ) : null}
      {sheets.map((k) => (
        <View
          key={k}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: side === 'right' ? k * edgeStep : -k * edgeStep,
            right: side === 'right' ? -k * edgeStep : k * edgeStep,
            backgroundColor: colors.paper,
            borderRadius: radius.radiusPhoto,
            ...rim,
            borderColor: line,
          }}
        />
      ))}
    </View>
  )
}

/** Props of BackStrip. */
export interface BackStripProps {
  readonly onPress: () => void
  /** The page's top and bottom on the screen. */
  readonly top: number
  readonly bottom: number
}

/**
 * 前のページ on a one-page view: the strip at the screen's left edge over the margin and the
 * binding (44pt wide; the page's words start further in), where the pages read show their edges.
 * A real button, so Switch Control and Voice Control reach it. Nothing is drawn on it.
 */
export function BackStrip({ onPress, top, bottom }: BackStripProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="前のページ"
      style={{
        position: 'absolute',
        left: 0,
        top,
        bottom,
        width: backStripWidth,
      }}
    />
  )
}

/** Props of SplitButtons. */
export interface SplitButtonsProps {
  readonly page: number
  readonly count: number
  readonly onTurn: (page: number) => void
}

/**
 * Two round glass buttons under the page, apart: 前のページ at the left and 次のページ
 * (アルバムを開く on the cover) at the right, at the page's edges. Where there is no page to turn
 * to, the button is not there (no back on the cover, no next on あとがき). Place it in the row
 * under the page.
 */
export function SplitButtons({ page, count, onTurn }: SplitButtonsProps) {
  return (
    <View
      pointerEvents="box-none"
      style={{
        flex: 1,
        alignSelf: 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {page > 0 ? (
        <GlassIconButton
          icon="back"
          label="前のページ"
          onPress={() => onTurn(page - 1)}
        />
      ) : (
        <View />
      )}
      {page < count - 1 ? (
        <GlassIconButton
          icon="forward"
          label={nextLabel(page)}
          onPress={() => onTurn(page + 1)}
        />
      ) : (
        <View />
      )}
    </View>
  )
}

/** Props of TurnCapsule. */
export interface TurnCapsuleProps {
  readonly page: number
  readonly count: number
  /** What the middle says (the ends' names: 表紙, あとがき), or nothing. */
  readonly middle?: string
  readonly onTurn: (page: number) => void
}

/**
 * The glass capsule under the page: ‹ and › round buttons, and between them the name of the end
 * the reader is at (or nothing; the page number is printed once, on the page). The buttons are
 * faint at the ends.
 */
export function TurnCapsule({ page, count, middle, onTurn }: TurnCapsuleProps) {
  const s = useSpace()
  return (
    <Glass
      style={{
        height: 48,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        gap: s('space2'),
      }}
    >
      <View style={{ opacity: page === 0 ? 0.35 : 1 }}>
        <GlassIconButton
          icon="back"
          label="前のページ"
          size={40}
          onPress={page === 0 ? undefined : () => onTurn(page - 1)}
        />
      </View>
      <View style={{ minWidth: 56, alignItems: 'center' }}>
        {middle ? (
          <Text
            variant="caption"
            color="inkSecondary"
            numberOfLines={1}
            maxScale={1.3}
          >
            {middle}
          </Text>
        ) : null}
      </View>
      <View style={{ opacity: page === count - 1 ? 0.35 : 1 }}>
        <GlassIconButton
          icon="forward"
          label={nextLabel(page)}
          size={40}
          onPress={page === count - 1 ? undefined : () => onTurn(page + 1)}
        />
      </View>
    </Glass>
  )
}
