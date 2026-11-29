import { rankUnitSize, textStyles, unitGap } from '@hinami/design'
import type { Rank as RankValue } from '@hinami/domain'
import { Text as RNText, View } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

/** Props of Rank. */
export interface RankProps {
  readonly rank: RankValue
  /** Numeral size. Defaults to the rank step (36). */
  readonly size?: number
  readonly width?: number
}

/**
 * A rank written as "1位": the numeral in Cormorant Garamond and a small 位 in mincho
 * (about 30% of the numeral) on the same baseline, an eighth of the numeral apart (unitGap). Decided ranks are gold, tentative
 * ranks are pale ink, and items not compared yet get an empty slot.
 */
export function Rank({ rank, size = textStyles.rank.size, width }: RankProps) {
  const theme = useTheme()
  const scale = Math.min(theme.textScale, textStyles.rank.maxScale ?? 1)
  const numeral = size * scale
  const slot = width ?? Math.round(numeral * 1.45)
  if (rank.state === 'none' || rank.value === undefined) {
    return <View style={{ width: slot }} accessibilityElementsHidden />
  }
  const color =
    rank.state === 'decided' ? theme.colors.gold : theme.colors.inkSecondary
  const label =
    rank.state === 'decided'
      ? `${rank.value}位`
      : `${rank.value}位、まだ決まっていません`
  return (
    <View
      style={{
        width: slot,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'baseline',
        gap: unitGap(numeral),
      }}
      accessible
      accessibilityLabel={label}
    >
      <RNText
        allowFontScaling={false}
        style={{
          ...fontOf('latin', theme.platform),
          fontSize: numeral,
          lineHeight: numeral * 1.05,
          color,
          fontVariant: ['lining-nums'],
        }}
      >
        {rank.value}
      </RNText>
      <RNText
        allowFontScaling={false}
        style={{
          ...fontOf('mincho', theme.platform),
          fontSize: rankUnitSize(numeral),
          color,
        }}
      >
        位
      </RNText>
    </View>
  )
}
