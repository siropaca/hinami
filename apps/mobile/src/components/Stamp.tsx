import {
  achievementStampText,
  dateStampNameY,
  dateStampText,
  fitStampLine,
  fitStampSubject,
  lockedDatePlaceholder,
  type OutlineSpec,
  type StampShape,
  type StampTextSpec,
  stampGeometry,
  stampStroke,
} from '@hinami/design'
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg'
import { fontOf, useTheme } from '../theme/theme'

/**
 * Draws one outline of a stamp.
 * @returns The SVG shape.
 */
function Outline({
  spec,
  stroke,
  width,
  dash,
}: {
  readonly spec: OutlineSpec
  readonly stroke: string
  readonly width: number
  readonly dash?: readonly number[]
}) {
  const paint = {
    fill: 'none',
    stroke,
    strokeWidth: width,
    strokeDasharray: dash ? [...dash] : undefined,
    strokeLinecap: 'round' as const,
  }
  if (spec.type === 'circle') return <Circle r={spec.r} {...paint} />
  if (spec.type === 'ellipse')
    return <Ellipse rx={spec.rx} ry={spec.ry} {...paint} />
  return (
    <Rect
      x={-spec.half}
      y={-spec.half}
      width={spec.half * 2}
      height={spec.half * 2}
      rx={spec.rx}
      {...paint}
    />
  )
}

/**
 * Length of an outline, for drawing the progress arc.
 * @param spec - The outline.
 * @returns Its perimeter in the 100 box.
 */
function perimeter(spec: OutlineSpec): number {
  if (spec.type === 'circle') return 2 * Math.PI * spec.r
  if (spec.type === 'ellipse') {
    const { rx: a, ry: b } = spec
    return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))
  }
  const side = spec.half * 2 - spec.rx * 2
  return side * 4 + 2 * Math.PI * spec.rx
}

/**
 * One centered line of stamp text. Given the stamp's shape, a line too wide for the frame at its
 * height is squeezed sideways (長体), as a long name is on a real date stamp.
 * @returns SVG text.
 */
function Line({
  y,
  spec,
  color,
  shape,
  squeezeTo,
  children,
}: {
  readonly y: number
  readonly spec: StampTextSpec
  readonly color: string
  /** Fit the line into this shape's frame (words that change: names and counts). */
  readonly shape?: StampShape
  /** A squeeze worked out already (what was counted, fitted with its size). */
  readonly squeezeTo?: number
  readonly children: string
}) {
  const { platform } = useTheme()
  const font = fontOf(spec.font, platform)
  const squeeze =
    squeezeTo ??
    (shape ? fitStampLine(children, shape, y, spec.size).squeeze : 1)
  const text = (
    <SvgText
      x={0}
      y={y}
      textAnchor="middle"
      fontFamily={font.fontFamily}
      fontWeight={spec.weight}
      fontSize={spec.size}
      letterSpacing={spec.letterSpacing}
      fill={color}
    >
      {children}
    </SvgText>
  )
  // Scaled about the stamp's middle line, where the text is centered.
  return squeeze < 1 ? <G transform={[{ scaleX: squeeze }]}>{text}</G> : text
}

/**
 * What was counted, centered in the band of an achievement stamp, as large as the band allows.
 * @returns SVG text.
 */
function Subject({
  shape,
  color,
  children,
}: {
  readonly shape: StampShape
  readonly color: string
  readonly children: string
}) {
  const fit = fitStampSubject(children, shape)
  return (
    <Line
      y={fit.y}
      spec={{ ...achievementStampText.subject, size: fit.size }}
      color={color}
      squeezeTo={fit.squeeze}
    >
      {children}
    </Line>
  )
}

/** Props of AchievementStamp. */
export interface AchievementStampProps {
  readonly shape: StampShape
  readonly size: number
  /** What was counted (種類の名前、同じ店、都道府県), set large in the band. */
  readonly subject: string
  /** Unlocked date in stamp form (26.11.29). Undefined = not unlocked. */
  readonly date?: string
  readonly bottom: string
  /** 0..1, drawn as the red ring on stamps that are not unlocked. */
  readonly progress?: number
  /** Text under a locked stamp ("1/2"). */
  readonly progressText?: string
  readonly tilt?: number
  /** Secret and not unlocked: only the outline and "?". */
  readonly secret?: boolean
}

/**
 * The red achievement stamp: the date in the top field, what was counted large in the band, the
 * count in the bottom field. What was counted takes the band, the widest part, because it is what
 * tells one stamp from another (the dates of a row of stamps look alike); the ink date stamp,
 * whose subject is the date, keeps the date there. Unlocked stamps are pressed in shu and tilted
 * a little. A stamp not unlocked yet is the place it will be pressed, as on a form (捺印欄): the
 * outer line and the band in thin solid rule, upright, the band word and an empty date row, with
 * no inner ring (a dotted line reads as a line to cut along); progress is a red ring over it.
 * Colour is left for what has happened: shu only once it is pressed.
 * The stamp is decoration: put its name and condition in text next to it.
 */
export function AchievementStamp(props: AchievementStampProps) {
  const { colors } = useTheme()
  const g = stampGeometry[props.shape]
  const band = `M${-g.bandHalf} ${-g.band}H${g.bandHalf}M${-g.bandHalf} ${g.band}H${g.bandHalf}`
  if (props.date) {
    const ink = colors.shu
    return (
      <Svg
        width={props.size}
        height={props.size}
        viewBox="-50 -50 100 100"
        aria-hidden
      >
        <G rotation={props.tilt ?? 0}>
          <Outline spec={g.outer} stroke={ink} width={stampStroke.outer} />
          <Outline spec={g.inner} stroke={ink} width={stampStroke.inner} />
          <Path d={band} stroke={ink} strokeWidth={stampStroke.inner} />
          <Line y={g.topY} spec={achievementStampText.date} color={ink}>
            {props.date}
          </Line>
          <Subject shape={props.shape} color={ink}>
            {props.subject}
          </Subject>
          <Line
            y={g.bottomY}
            spec={achievementStampText.bottom}
            color={ink}
            shape={props.shape}
          >
            {props.bottom}
          </Line>
        </G>
      </Svg>
    )
  }
  const length = perimeter(g.outer)
  const progress = Math.min(1, Math.max(0, props.progress ?? 0))
  const ring =
    progress > 0 ? (
      <G rotation={-90}>
        <Outline
          // Rotated a quarter turn so the ring starts at the top; swap the oval's radii so
          // it still lies on the outline.
          spec={
            g.outer.type === 'ellipse'
              ? { ...g.outer, rx: g.outer.ry, ry: g.outer.rx }
              : g.outer
          }
          stroke={colors.shu}
          width={stampStroke.outer}
          dash={[progress * length, length]}
        />
      </G>
    ) : null
  return (
    <Svg
      width={props.size}
      height={props.size}
      viewBox="-50 -50 100 100"
      aria-hidden
    >
      <Outline spec={g.outer} stroke={colors.rule} width={stampStroke.outer} />
      {ring}
      <Path d={band} stroke={colors.rule} strokeWidth={stampStroke.inner} />
      <Line
        y={g.topY}
        spec={{ ...achievementStampText.date, weight: '400' }}
        color={colors.rule}
      >
        {lockedDatePlaceholder}
      </Line>
      <Subject shape={props.shape} color={colors.inkSecondary}>
        {props.secret ? '？' : props.subject}
      </Subject>
      <Line
        y={g.bottomY}
        spec={achievementStampText.progress}
        color={colors.inkSecondary}
      >
        {props.progressText ?? ''}
      </Line>
    </Svg>
  )
}

/** Props of DateStamp. */
export interface DateStampProps {
  readonly size: number
  /** Date in stamp form (26.11.29). */
  readonly date: string
  readonly tilt?: number
  /** Override the ink (the camera draws on dark). */
  readonly color?: string
  /**
   * What is set large in the band in place of HINAMI, as an achievement stamp sets what it
   * counted (友だち on the friends seal).
   */
  readonly band?: string
}

/**
 * The ink date stamp pressed into the strip when a record is kept: the date in the top field,
 * HINAMI in the band and ひなみ below, as an achievement stamp sets what it counted in the band.
 * The name is never written in its kanji (most people misread it); the kana teaches its reading.
 */
export function DateStamp({
  size,
  date,
  tilt = -4,
  color,
  band: word,
}: DateStampProps) {
  const { colors } = useTheme()
  const ink = color ?? colors.ink
  const g = stampGeometry.circle
  const band = `M${-g.bandHalf} ${-g.band}H${g.bandHalf}M${-g.bandHalf} ${g.band}H${g.bandHalf}`
  return (
    <Svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
      <G rotation={tilt}>
        <Outline spec={g.outer} stroke={ink} width={stampStroke.outer} />
        <Outline spec={g.inner} stroke={ink} width={stampStroke.inner} />
        <Path d={band} stroke={ink} strokeWidth={stampStroke.inner} />
        <Line y={g.topY} spec={dateStampText.date} color={ink}>
          {date}
        </Line>
        {word ? (
          <Subject shape="circle" color={ink}>
            {word}
          </Subject>
        ) : (
          <Line y={dateStampNameY} spec={dateStampText.name} color={ink}>
            HINAMI
          </Line>
        )}
        <Line y={g.bottomY - 1} spec={dateStampText.bottom} color={ink}>
          ひなみ
        </Line>
      </G>
    </Svg>
  )
}
