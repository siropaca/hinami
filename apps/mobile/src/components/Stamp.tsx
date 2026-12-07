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
import type { ReactNode } from 'react'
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
  /**
   * How a stamp not unlocked is drawn, as a design option to compare (not given: the faint outline
   * with a dotted inner ring, as it is). UnearnedLook.
   */
  readonly unearned?: UnearnedLook
}

/**
 * Design options for a stamp not unlocked yet. Both leave colour for what has happened: shu only
 * once it is pressed.
 * - emboss (空押し): pressed into the paper without ink, lit from the top left.
 * - frame (捺印欄): the place it will be pressed, as on a form: the outer line and the band in thin
 *   solid rule, upright, the band word and an empty date row. No inner ring (a dotted line reads
 *   as a line to cut along).
 */
export type UnearnedLook = 'emboss' | 'frame'

/**
 * Tones of a stamp pressed into the paper without ink (空押し), lit from the top left: the shade
 * on the upper-left wall of each groove, a light on the lower-right wall. On dark paper the light
 * is only a little lighter than the paper and the shade near black. With Increase Contrast the
 * shade is stronger (darker, and wider below).
 */
const embossTones = {
  light: { shade: '#C2B7A5', shadeHigh: '#958A79', light: '#FFFDF8' },
  dark: { shade: '#050403', shadeHigh: '#000000', light: '#322C25' },
} as const

/** The pressed lines of a blind emboss, in points: their width and how far each wall is offset. */
const embossLine = { width: 0.9, widthHigh: 1.2, offset: 0.5 } as const

/**
 * The red achievement stamp: the date in the top field, what was counted large in the band, the
 * count in the bottom field. What was counted takes the band, the widest part, because it is what
 * tells one stamp from another (the dates of a row of stamps look alike); the ink date stamp,
 * whose subject is the date, keeps the date there. Unlocked stamps are pressed in shu and tilted
 * a little; stamps not unlocked yet show the outline in the rule color (or, as a design option,
 * are pressed without ink or drawn as the frame to press in: UnearnedLook) and progress as a red
 * ring.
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
  if (props.unearned === 'emboss') {
    return (
      <EmbossedStamp
        shape={props.shape}
        size={props.size}
        subject={props.secret ? '？' : props.subject}
        bottom={props.progressText ?? ''}
      >
        {ring}
      </EmbossedStamp>
    )
  }
  return (
    <Svg
      width={props.size}
      height={props.size}
      viewBox="-50 -50 100 100"
      aria-hidden
    >
      <Outline spec={g.outer} stroke={colors.rule} width={stampStroke.outer} />
      {ring}
      {props.unearned === 'frame' ? null : (
        <Outline
          spec={g.inner}
          stroke={colors.rule}
          width={stampStroke.inner}
          dash={[2, 3]}
        />
      )}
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

/**
 * One wall of a blind emboss: every line and letter of the stamp in one tone (the shade or the
 * light), to be offset from where the groove lies.
 * @returns SVG shapes.
 */
function EmbossWall({
  shape,
  subject,
  bottom,
  color,
  width,
}: {
  readonly shape: StampShape
  readonly subject: string
  readonly bottom: string
  readonly color: string
  /** Line width in the 100 box. */
  readonly width: number
}) {
  const g = stampGeometry[shape]
  const band = `M${-g.bandHalf} ${-g.band}H${g.bandHalf}M${-g.bandHalf} ${g.band}H${g.bandHalf}`
  return (
    <>
      <Outline spec={g.outer} stroke={color} width={width} />
      <Outline spec={g.inner} stroke={color} width={width} />
      <Path d={band} stroke={color} strokeWidth={width} />
      <Subject shape={shape} color={color}>
        {subject}
      </Subject>
      {bottom ? (
        <Line y={g.bottomY} spec={achievementStampText.progress} color={color}>
          {bottom}
        </Line>
      ) : null}
    </>
  )
}

/**
 * A stamp not earned yet, pressed into the paper without ink (空押し): its outlines, band lines,
 * band word and bottom field are grooves lit from the top left, each drawn as a shade stroke a
 * half point up-left and a light stroke a half point down-right. The letters keep the paper on
 * their floor, so only their walls show. The date row stays empty: the date is pressed when it is
 * earned. Whatever is given as children (the red ring of progress) is drawn over the impression.
 * @returns SVG.
 */
function EmbossedStamp({
  shape,
  size,
  subject,
  bottom,
  children,
}: {
  readonly shape: StampShape
  readonly size: number
  readonly subject: string
  readonly bottom: string
  readonly children?: ReactNode
}) {
  const { colors, appearance, highContrast } = useTheme()
  const g = stampGeometry[shape]
  // Points to the 100 box.
  const unit = 100 / size
  const o = embossLine.offset * unit
  const tones = embossTones[appearance]
  return (
    <Svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
      <G transform={[{ translateX: o }, { translateY: o }]}>
        <EmbossWall
          shape={shape}
          subject={subject}
          bottom={bottom}
          color={tones.light}
          width={embossLine.width * unit}
        />
      </G>
      <G transform={[{ translateX: -o }, { translateY: -o }]}>
        <EmbossWall
          shape={shape}
          subject={subject}
          bottom={bottom}
          color={highContrast ? tones.shadeHigh : tones.shade}
          width={
            (highContrast ? embossLine.widthHigh : embossLine.width) * unit
          }
        />
      </G>
      {/* The floor of the pressed letters. */}
      <Subject shape={shape} color={colors.paper}>
        {subject}
      </Subject>
      {bottom ? (
        <Line
          y={g.bottomY}
          spec={achievementStampText.progress}
          color={colors.paper}
        >
          {bottom}
        </Line>
      ) : null}
      {children}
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
