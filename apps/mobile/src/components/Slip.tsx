import { fitName, radius, textStyles } from '@hinami/design'
import { Text as RNText, View } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

/** Props of Slip. */
export interface SlipProps {
  readonly name: string
  readonly size: number
  /** Kind shown small at the bottom (卵料理). Hidden on small slips. */
  readonly kind?: string
  /** The kind's one-character seal, pressed on small slips instead of the name's first letter. */
  readonly seal?: string
}

/**
 * At this size and below, the slip shows only the first character, like a name seal. Small
 * slips sit in lists next to the name in text, so the slip only needs to be a sign of the item.
 */
const monogramMax = 60

/**
 * The largest the name on a slip is set: the page title's size (titleLarge). Without it a short
 * name on an opened slip (362pt) grows past every heading on the page and stops reading as a
 * printed slip.
 */
const nameMax = textStyles.titleLarge.size

/**
 * The first meaningful character of a name (skips spaces and brackets).
 * @param name - The name.
 * @returns One character.
 */
function initialOf(name: string): string {
  for (const ch of name) {
    if (!/[\s「」『』（）()【】・]/.test(ch)) return ch
  }
  return name.slice(0, 1)
}

/**
 * The square slip for an item without a photo, set like a printed menu slip: the name in
 * mincho, always horizontal (short names too, so every slip reads the same way), broken by
 * Japanese rules (fitName) and shrunk so the whole name fits (3 lines on middle slips, 4 on
 * large ones) before it is cut, and never set larger than the page title. Slips of 60pt or less (in lists, next to the name in text) are
 * the kind's one-character seal (一字印) instead (SealSlip).
 */
export function Slip({ name, size, kind, seal }: SlipProps) {
  const { colors, platform } = useTheme()
  if (size <= monogramMax)
    return <SealSlip name={name} size={size} seal={seal} />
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
  return (
    <View accessible accessibilityLabel={`${name}、写真なし`} style={box}>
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
 * A small slip (in lists, next to the name in text): the kind's one character in a thin ink
 * square the size of a photo, like a name seal (一字印). Only the frame and the character, on the
 * paper or the glass behind it: a tinted face around a smaller frame read as a second square.
 */
function SealSlip({
  name,
  size,
  seal,
}: {
  readonly name: string
  readonly size: number
  readonly seal?: string
}) {
  const { colors, platform } = useTheme()
  const f = Math.round(size * 0.5)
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
      <RNText
        allowFontScaling={false}
        style={{
          ...fontOf('minchoBold', platform),
          fontSize: f,
          lineHeight: f * 1.08,
          color: colors.ink,
        }}
      >
        {seal ?? initialOf(name)}
      </RNText>
    </View>
  )
}
