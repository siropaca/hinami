import { fitName, radius } from '@hinami/design'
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

/** Names up to this many characters are set vertically, one character per line. */
const verticalMax = 3

/**
 * At this size and below, the slip shows only the first character, like a name seal. Small
 * slips sit in lists next to the name in text, so the slip only needs to be a sign of the item.
 */
const monogramMax = 60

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
 * mincho. Names of three characters or less stand vertically; longer names lie horizontally,
 * broken by Japanese rules (fitName) and shrunk so the whole name fits (2 lines on small slips,
 * 3 on middle ones, 4 on large ones) before it is cut. Slips of 60pt or less (in lists, next to
 * the name in text) carry the kind's one-character seal (一字印) in a thin ink square instead.
 */
export function Slip({ name, size, kind, seal }: SlipProps) {
  const { colors, platform } = useTheme()
  const chars = [...name]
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
  let body: React.ReactNode
  if (size <= monogramMax) {
    // A small seal: the kind's character in a thin ink square, like a name seal (一字印).
    const box = Math.round(size * 0.62)
    const f = Math.round(box * 0.62)
    body = (
      <View
        style={{
          width: box,
          height: box,
          borderWidth: Math.max(1, size / 40),
          borderColor: colors.ink,
          borderRadius: 2,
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
  } else if (chars.length <= verticalMax) {
    const f = Math.max(9, Math.round(size * 0.19))
    body = (
      <View style={{ alignItems: 'center' }}>
        {chars.map((ch, i) => (
          <RNText
            // biome-ignore lint/suspicious/noArrayIndexKey: characters repeat
            key={i}
            allowFontScaling={false}
            style={{
              ...mincho,
              fontSize: f,
              lineHeight: f * 1.2,
              color: colors.ink,
            }}
          >
            {ch}
          </RNText>
        ))}
      </View>
    )
  } else {
    const maxLines = size >= 100 ? 4 : size >= 54 ? 3 : 2
    const min = Math.max(9, size * 0.082)
    const fit = fitName(
      name,
      size - pad * 2,
      Math.max(min, Math.round(size * (size < 80 ? 0.2 : 0.15))),
      min,
      maxLines,
    )
    body = (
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
  }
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
