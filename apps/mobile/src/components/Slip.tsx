import { fitName, radius, textStyles } from '@hinami/design'
import { Text as RNText, View } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'
import { GroupMark } from './GroupMark'

/** Props of Slip. */
export interface SlipProps {
  readonly name: string
  readonly size: number
  /** Kind shown small at the bottom (卵料理). Hidden on small slips. */
  readonly kind?: string
  /** The item's top kind (Kind.group): its mark is set faintly behind the name, or in the frame. */
  readonly group?: string
}

/**
 * At this size and below, the slip shows only the mark of the item's top kind in a frame. Small
 * slips sit in lists next to the name in text, so the slip only needs to be a sign of the item.
 */
const markSlipMax = 60

/**
 * The mark behind the name, against the slip's side (the mark's own drawing fills about 3/4 of
 * it). Large enough that its outline runs outside the name: a mark the size of the name sat
 * right behind it, its telling parts (the rim of a bowl, the eye of a fish) hidden by the letters.
 */
const watermarkRatio = 0.8

/**
 * The lines of the mark behind the name, at every slip size: a thin line, like the photo corners
 * and the rules, so the large mark stays a faint drawing and never a heavy sign against the name.
 */
const watermarkLine = 1.5

/** The mark in the frame of a small slip, against the slip's side. */
const framedMarkRatio = 0.62

/**
 * The largest the name on a slip is set: the page title's size (titleLarge). Without it a short
 * name on an opened slip (362pt) grows past every heading on the page and stops reading as a
 * printed slip.
 */
const nameMax = textStyles.titleLarge.size

/**
 * The square slip for an item without a photo, set like a printed menu slip: the name in
 * mincho, always horizontal (short names too, so every slip reads the same way), broken by
 * Japanese rules (fitName) and shrunk so the whole name fits (3 lines on middle slips, 4 on
 * large ones) before it is cut, and never set larger than the page title. Behind the name, the
 * mark of the item's top kind is set faintly in the ink of the rules, so the slip says what sort
 * of dish it is before the name is read (作り手の指摘、2026-12-10). Slips of 60pt or less (in
 * lists, next to the name in text) are the mark alone in a thin frame instead (MarkSlip).
 */
export function Slip({ name, size, kind, group }: SlipProps) {
  const { colors, platform } = useTheme()
  if (size <= markSlipMax)
    return <MarkSlip name={name} size={size} group={group} />
  const showKind = kind !== undefined && size >= 80
  const pad = Math.round(size * 0.1)
  const box = {
    width: size,
    height: size,
    borderRadius: radius.radiusPhoto,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: pad,
    // Keep the name clear of the kind printed at the bottom.
    paddingBottom: showKind ? Math.round(size * 0.12) : 0,
  }
  const mincho = fontOf('mincho', platform)
  const maxLines = size >= 100 ? 4 : 3
  const base = Math.min(
    nameMax,
    Math.max(9, Math.round(size * (size < 80 ? 0.2 : 0.15))),
  )
  // A long name may shrink to three quarters of where it starts (never below 9pt), so the cap
  // on large slips leaves room to shrink instead of cutting the name.
  const min = Math.max(9, Math.min(size * 0.082, base * 0.75))
  const fit = fitName(name, size - pad * 2, base, min, maxLines)
  const body = (
    <RNText
      allowFontScaling={false}
      style={{
        ...mincho,
        fontSize: fit.fontSize,
        lineHeight: fit.fontSize * 1.42,
        color: colors.ink,
        textAlign: 'center',
      }}
    >
      {fit.lines.join('\n')}
    </RNText>
  )
  const mark = Math.round(size * watermarkRatio)
  return (
    <View accessible accessibilityLabel={`${name}、写真なし`} style={box}>
      {/* Centred with the name: both keep clear of the kind printed at the bottom. */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: box.paddingBottom,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <GroupMark
          group={group}
          size={mark}
          color={colors.rule}
          lineWidth={watermarkLine}
        />
      </View>
      {body}
      {showKind ? (
        <RNText
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            position: 'absolute',
            left: pad,
            right: pad,
            bottom: Math.round(size * 0.07),
            textAlign: 'center',
            fontSize: 10,
            color: colors.inkSecondary,
            ...fontOf('sans', platform),
          }}
        >
          {kind}
        </RNText>
      ) : null}
    </View>
  )
}

/**
 * A small slip (in lists, next to the name in text): the mark of the item's top kind in a thin
 * ink square the size of a photo. Only the frame and the mark, on the paper or the glass behind
 * it: a tinted face around a smaller frame read as a second square. The mark took the place of
 * the kind's one character (一字印), which read as a word to be read rather than a sign
 * (作り手の指摘、2026-12-10).
 */
function MarkSlip({
  name,
  size,
  group,
}: {
  readonly name: string
  readonly size: number
  readonly group?: string
}) {
  const { colors } = useTheme()
  return (
    <View
      accessible
      accessibilityLabel={`${name}、写真なし`}
      style={{
        width: size,
        height: size,
        borderWidth: Math.max(1, size / 40),
        borderColor: colors.ink,
        borderRadius: radius.radiusPhoto,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <GroupMark
        group={group}
        size={Math.round(size * framedMarkRatio)}
        color={colors.ink}
      />
    </View>
  )
}
