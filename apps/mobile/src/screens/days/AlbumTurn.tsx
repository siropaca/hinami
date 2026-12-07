import { paletteFor, radius } from '@hinami/design'
import { useId } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { AlbumVM } from './types'

/**
 * How the album's pages are turned besides swiping (the design options of アルバムのめくり方).
 * - glass: the glass capsule under the page with ‹ ›, naming only the ends (表紙, あとがき).
 * - corner: no bar; the page reaches the bottom edge and its fore-edge corner is folded up
 *   (次のページ), with a quieter corner at the binding side for 前のページ.
 * - dots: page dots under the page, as the OS draws them (no glass).
 * - capsule: the glass capsule whose middle always says where the reader is (「2 / 7」).
 */
export type AlbumTurnStyle = 'glass' | 'corner' | 'dots' | 'capsule'

/** Leg of the folded corner that turns to the next page (points). */
const cornerLeg = 26

/** Leg of the quieter corner (前のページ on a one-page view, at the binding side). */
const quietLeg = 20

/** How much of the quieter corner shows. */
const quietOpacity = 0.8

/** Width of the soft shadow the lifted corner casts on the page along its fold. */
const foldShadowWidth = 3.5

/** The corner's touch area (a square at the page's corner), and the room the page keeps clear. */
export const cornerTouch = 44

/** Height of the row of page dots. */
export const dotsHeight = 28

/** Diameter of a page dot and the gap between dots (as the OS's page control). */
const dot = 7
const dotGap = 9

/** Height of the glass capsule's row under the page. */
export const capsuleRow = 56

/**
 * Where the reader is in an album, as the page is numbered: the ends by name, the pages between
 * by the number printed at their foot (the cover is not counted, and the last page, あとがき,
 * carries no number).
 * @param vm - Album.
 * @param page - Page index (0 is the cover).
 * @returns The short form (「表紙」「2 / 7」) and the spoken form (「2ページ目、全7ページ」).
 */
export function albumPlace(
  vm: AlbumVM,
  page: number,
): { readonly short: string; readonly spoken: string } {
  const current = vm.pages[page]
  if (current?.type === 'cover') return { short: '表紙', spoken: '表紙' }
  if (current?.type === 'colophon')
    return { short: 'あとがき', spoken: 'あとがき' }
  const numbered = vm.pages.filter(
    (p) => p.type !== 'cover' && p.type !== 'colophon',
  ).length
  return {
    short: `${page} / ${numbered}`,
    spoken: `${page}ページ目、全${numbered}ページ`,
  }
}

/**
 * The label of the turn forward from a page: the cover opens the album.
 * @param page - Page index (0 is the cover).
 * @returns 「アルバムを開く」 or 「次のページ」.
 */
export function nextLabel(page: number): string {
  return page === 0 ? 'アルバムを開く' : '次のページ'
}

/** Props of TurnCorner. */
export interface TurnCornerProps {
  /** The page's bottom corner it is folded at. */
  readonly at: 'left' | 'right'
  readonly label: string
  readonly onPress?: () => void
  /** Smaller and fainter: 前のページ at the binding side of a one-page view. */
  readonly quiet?: boolean
  /**
   * On the cover's ink cloth: the corner shows the paper under the cloth (fixed, as the cloth is,
   * in both papers).
   */
  readonly onCloth?: boolean
}

/**
 * A page's bottom corner, folded up as a reader lifts it to turn the page (a dog-ear): a right
 * triangle at the corner, one step darker than the page and shaded toward the fold, with a soft
 * shadow on the page along the fold, so it reads as lifted. On the cover's cloth it shows the
 * paper under it. The triangle stays inside the corner's square (clear of the page number); the
 * square is the touch area. Place it in a box the size of the page.
 */
export function TurnCorner({
  at,
  label,
  onPress,
  quiet,
  onCloth,
}: TurnCornerProps) {
  const { colors, appearance, highContrast } = useTheme()
  const kinari = paletteFor('light', highContrast)
  const leg = quiet ? quietLeg : cornerLeg
  const b = cornerTouch
  const r = radius.radiusPhoto
  const k = foldShadowWidth * Math.SQRT2
  const fold = onCloth ? kinari.rule : colors.rule
  const tip = onCloth ? kinari.paper : colors.surface
  const shadow = appearance === 'dark' || onCloth ? 0.4 : 0.16
  const mid = b - leg / 2
  const inward = mid - foldShadowWidth / Math.SQRT2
  // Unique per corner: the gallery draws both papers in one document.
  const id = `corner-${useId().replace(/[^\w-]/g, '')}`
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
        style={{
          opacity: quiet ? quietOpacity : 1,
          transform: at === 'left' ? [{ scaleX: -1 }] : [],
        }}
      >
        <Svg width={b} height={b} aria-hidden>
          <Defs>
            <LinearGradient
              id={`${id}-shade`}
              gradientUnits="userSpaceOnUse"
              x1={mid}
              y1={mid}
              x2={inward}
              y2={inward}
            >
              <Stop offset="0" stopColor="#000" stopOpacity={shadow} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient
              id={`${id}-flap`}
              gradientUnits="userSpaceOnUse"
              x1={mid}
              y1={mid}
              x2={b}
              y2={b}
            >
              <Stop offset="0" stopColor={fold} />
              <Stop offset="1" stopColor={tip} />
            </LinearGradient>
          </Defs>
          {quiet ? null : (
            <Path
              d={`M${b - leg} ${b} L${b} ${b - leg} L${b} ${b - leg - k} L${b - leg - k} ${b} Z`}
              fill={`url(#${id}-shade)`}
            />
          )}
          <Path
            d={`M${b - leg} ${b} L${b - r} ${b} Q${b} ${b} ${b} ${b - r} L${b} ${b - leg} Z`}
            fill={`url(#${id}-flap)`}
          />
          <Line
            x1={b - leg}
            y1={b}
            x2={b}
            y2={b - leg}
            stroke={onCloth ? kinari.paper : colors.paper}
            strokeOpacity={0.7}
            strokeWidth={0.75}
          />
        </Svg>
      </View>
    </Pressable>
  )
}

/** Props of PageDots. */
export interface PageDotsProps {
  readonly count: number
  readonly index: number
  /** Turns to a page. */
  readonly onTurn: (page: number) => void
  /** Spoken value (「2ページ目、全7ページ」). */
  readonly value: string
}

/**
 * Page dots under the page, as the OS's page control: one dot a page, the current one in ink and
 * the others in the rule's color. A tap left of the current dot turns back, right of it turns
 * forward. Read aloud as one adjustable element (swipe up and down to turn).
 */
export function PageDots({ count, index, onTurn, value }: PageDotsProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const pad = s('space4')
  const current = pad + index * (dot + dotGap) + dot / 2
  const width = pad * 2 + count * dot + (count - 1) * dotGap
  const slop = (cornerTouch - dotsHeight) / 2
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="アルバムのページ"
      aria-valuetext={value}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment') onTurn(index + 1)
        if (e.nativeEvent.actionName === 'decrement') onTurn(index - 1)
      }}
      style={{
        width,
        height: dotsHeight,
        paddingHorizontal: pad,
        flexDirection: 'row',
        alignItems: 'center',
        gap: dotGap,
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: dots stand for page positions
          key={i}
          style={{
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: i === index ? colors.ink : colors.rule,
          }}
        />
      ))}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        hitSlop={{ top: slop, bottom: slop }}
        onPress={() => onTurn(index - 1)}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: current,
        }}
      />
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        hitSlop={{ top: slop, bottom: slop }}
        onPress={() => onTurn(index + 1)}
        style={{
          position: 'absolute',
          left: current,
          top: 0,
          bottom: 0,
          right: 0,
        }}
      />
    </View>
  )
}

/** Props of TurnCapsule. */
export interface TurnCapsuleProps {
  readonly page: number
  readonly count: number
  /** What the middle says: the place always (option c), or only the ends' names. */
  readonly middle?: string
  /** The middle read aloud (「2ページ目、全7ページ」 for 「2 / 7」). */
  readonly spoken?: string
  readonly onTurn: (page: number) => void
}

/**
 * The glass capsule under the page: ‹ and › round buttons, and between them a word on where the
 * reader is (or nothing). The buttons are faint at the ends.
 */
export function TurnCapsule({
  page,
  count,
  middle,
  spoken,
  onTurn,
}: TurnCapsuleProps) {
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
            accessibilityLabel={spoken ?? middle}
            style={{ fontVariant: ['tabular-nums'] }}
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
