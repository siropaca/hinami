import { Text as RNText, View } from 'react-native'
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg'
import { fontOf, useTheme } from '../../theme/theme'
import { Cloth } from './TitleSlip'

/**
 * The closed album at the size of a print (3:4), drawn for that size: hairline thread, a slip in
 * the cover's proportion, light falling on the cloth from above. Its words never grow.
 */
export const albumBookSize = { width: 54, height: 72 } as const

/** The stitched margin along the spine, and where the thread runs in it. */
const spine = { width: 7, thread: 4 } as const

/** The title slip: in the cover's proportion, a little in from the spine and the head. */
const slipBox = { x: 11, y: 6, width: 17, height: 23 } as const

/** Holes of 四つ目綴じ: this far from the head and the tail, evenly between. */
const holeInset = 10

/** Contact shadow, so the book rests on the card rather than floating above it. */
const restOn = {
  light:
    '0 0.5px 1px rgba(22, 19, 15, 0.30), 0 1.5px 3px rgba(22, 19, 15, 0.10)',
  dark: '0 0.5px 1px rgba(0, 0, 0, 0.50), 0 1.5px 3px rgba(0, 0, 0, 0.30)',
} as const

/** Corners: square at the bound spine, a little rounded at the fore-edge. */
const corners = {
  borderTopLeftRadius: 0.5,
  borderBottomLeftRadius: 0.5,
  borderTopRightRadius: 2,
  borderBottomRightRadius: 2,
} as const

/**
 * The closed album, small: the same ink cloth, thread and gold as the cover (drawn inside Cloth,
 * so the colors are the cover's own), with only the slip's one word (秋, or the year).
 * Decoration for VoiceOver: the card's running head carries the album's name.
 * @returns The small album.
 */
export function AlbumBook({ slip }: { readonly slip: string }) {
  const { appearance } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        ...albumBookSize,
        ...corners,
        boxShadow: restOn[appearance],
      }}
    >
      <Cloth>
        <ClothFace slip={slip} />
      </Cloth>
    </View>
  )
}

/**
 * The cover's face on the cloth (inside Cloth: `paper` is the cloth, `ink` the thread, `gold`
 * the slip).
 * @returns The face.
 */
function ClothFace({ slip }: { readonly slip: string }) {
  const { colors, platform } = useTheme()
  const { width: w, height: h } = albumBookSize
  const year = /^\d+$/.test(slip)
  const edge = { stroke: colors.paper, strokeOpacity: 0.35, strokeWidth: 0.5 }
  return (
    <View
      style={{
        flex: 1,
        ...corners,
        overflow: 'hidden',
        backgroundColor: colors.paper,
      }}
    >
      <Svg width={w} height={h} aria-hidden>
        <Defs>
          <LinearGradient id="albumBookLight" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.04} />
            <Stop offset="0.4" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.08} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={h} fill="url(#albumBookLight)" />
        <Line
          x1={0}
          y1={0.25}
          x2={w}
          y2={0.25}
          stroke="#FFFFFF"
          strokeOpacity={0.1}
          strokeWidth={0.5}
        />
        <Line
          x1={spine.width}
          y1={0}
          x2={spine.width}
          y2={h}
          stroke={colors.ink}
          strokeOpacity={0.12}
          strokeWidth={0.5}
        />
        <Stitches height={h} thread={colors.ink} />
        <Rect
          x={slipBox.x}
          y={slipBox.y}
          width={slipBox.width}
          height={slipBox.height}
          fill={colors.gold}
        />
        {/* The slip's paper thickness: a fine shade on its right and bottom edges. */}
        <Line
          x1={slipBox.x + slipBox.width - 0.25}
          y1={slipBox.y}
          x2={slipBox.x + slipBox.width - 0.25}
          y2={slipBox.y + slipBox.height}
          {...edge}
        />
        <Line
          x1={slipBox.x}
          y1={slipBox.y + slipBox.height - 0.25}
          x2={slipBox.x + slipBox.width}
          y2={slipBox.y + slipBox.height - 0.25}
          {...edge}
        />
        <Rect
          x={slipBox.x + 1.6}
          y={slipBox.y + 1.6}
          width={slipBox.width - 3.2}
          height={slipBox.height - 3.2}
          fill="none"
          stroke={colors.paper}
          strokeOpacity={0.75}
          strokeWidth={0.5}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          left: slipBox.x,
          top: slipBox.y,
          width: slipBox.width,
          height: slipBox.height,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <RNText
          allowFontScaling={false}
          style={{
            ...fontOf(year ? 'latin' : 'minchoBold', platform),
            fontSize: year ? 7 : 9,
            lineHeight: 10,
            color: colors.paper,
            fontVariant: year ? ['lining-nums'] : undefined,
          }}
        >
          {slip}
        </RNText>
      </View>
    </View>
  )
}

/**
 * The thread of 四つ目綴じ: it runs along the spine between the four holes and over the head and
 * the tail, and wraps round the spine's edge at each hole. A hole is where the thread dips into
 * the cloth (a short break in the line), not a drawn ring.
 * @returns SVG lines.
 */
function Stitches({
  height,
  thread,
}: {
  readonly height: number
  readonly thread: string
}) {
  const step = (height - holeInset * 2) / 3
  const holes = [0, 1, 2, 3].map((i) => holeInset + step * i)
  const dip = 0.7
  const stops = [0, ...holes, height]
  const runs = stops.slice(1).map((end, i) => {
    const start = stops[i] ?? 0
    return {
      from: i === 0 ? start : start + dip,
      to: i === stops.length - 2 ? end : end - dip,
    }
  })
  const line = { stroke: thread, strokeOpacity: 0.8, strokeWidth: 0.75 }
  return (
    <>
      {runs.map((r) => (
        <Line
          key={`run-${r.from}`}
          x1={spine.thread}
          y1={r.from}
          x2={spine.thread}
          y2={r.to}
          {...line}
        />
      ))}
      {holes.map((y) => (
        <Line
          key={`wrap-${y}`}
          x1={spine.thread - 0.7}
          y1={y}
          x2={0}
          y2={y}
          {...line}
        />
      ))}
    </>
  )
}
