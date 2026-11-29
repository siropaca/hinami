import { radius } from '@hinami/design'
import { Text as RNText, View } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

/** Props of Slip. */
export interface SlipProps {
  readonly name: string
  readonly size: number
  /** Kind shown small at the bottom (卵料理). Hidden on small slips. */
  readonly kind?: string
}

/** Names up to this many characters are set vertically, one character per line. */
const verticalMax = 3

/**
 * The square slip for an item without a photo, set like a printed menu slip: the name in
 * mincho, horizontal (two lines at most), or vertical for names of three characters or less.
 * React Native has no vertical text, so only short names are stacked.
 */
export function Slip({ name, size, kind }: SlipProps) {
  const { colors, platform } = useTheme()
  const vertical = [...name].length <= verticalMax
  const fontSize = Math.max(9, Math.round(size * (vertical ? 0.19 : 0.15)))
  const showKind = kind !== undefined && size >= 80
  return (
    <View
      accessible
      accessibilityLabel={`${name}、写真なし`}
      style={{
        width: size,
        height: size,
        borderRadius: radius.radiusPhoto,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: Math.round(size * 0.08),
      }}
    >
      {vertical ? (
        <View style={{ alignItems: 'center' }}>
          {[...name].map((ch, i) => (
            <RNText
              // biome-ignore lint/suspicious/noArrayIndexKey: characters repeat
              key={i}
              allowFontScaling={false}
              style={{
                ...fontOf('mincho', platform),
                fontSize,
                lineHeight: fontSize * 1.2,
                color: colors.ink,
              }}
            >
              {ch}
            </RNText>
          ))}
        </View>
      ) : (
        <RNText
          allowFontScaling={false}
          numberOfLines={2}
          style={{
            ...fontOf('mincho', platform),
            fontSize,
            lineHeight: fontSize * 1.4,
            color: colors.ink,
            textAlign: 'center',
          }}
        >
          {name}
        </RNText>
      )}
      {showKind ? (
        <RNText
          allowFontScaling={false}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: Math.round(size * 0.08),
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
