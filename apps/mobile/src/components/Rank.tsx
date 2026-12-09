import { line, rankUnitSize, textStyles, unitGap } from '@hinami/design'
import type { Rank as RankValue } from '@hinami/domain'
import { Text as RNText, type TextStyle, View } from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

/** Props of Rank. */
export interface RankProps {
  readonly rank: RankValue
  /** Numeral size. Defaults to the rank step (36). */
  readonly size?: number
  readonly width?: number
}

/** How much of 「-位」 shows: half, so an item with no rank yet stays quieter than a tentative rank. */
const noRankOpacity = 0.5

/**
 * A short rule standing in for the numeral of an item with no rank yet, so the slot reads 「-位」.
 * It is shorter than a figure and thin: a long rule before 位 reads as 一位 (first place). It is
 * drawn rather than set in Cormorant, whose hyphen is a slanted brush stroke. An unseen figure set
 * in the numeral's own style gives the box the numeral's height and baseline, so 位 sits where it
 * does after a number; the rule rides at the middle of that line.
 */
function NoRankFigure({
  numeralStyle,
  numeral,
  color,
}: {
  readonly numeralStyle: TextStyle
  readonly numeral: number
  readonly color: string
}) {
  return (
    <View
      style={{ width: Math.round(numeral * 0.45) }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <RNText
        allowFontScaling={false}
        style={[numeralStyle, { color: 'transparent' }]}
      >
        0
      </RNText>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: Math.round(numeral * 0.28),
            height: Math.max(line.noteRule, numeral * 0.05),
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  )
}

/**
 * A rank written as "1位": the numeral in Cormorant Garamond and a small 位 in mincho
 * (about 30% of the numeral) on the same baseline, an eighth of the numeral apart (unitGap). Decided ranks are gold, tentative
 * ranks are pale ink, and an item with no rank yet reads 「-位」 in pale ink at half opacity (noRankOpacity), in the same
 * slot and type as a number, so it stays quieter than any rank.
 */
export function Rank({ rank, size = textStyles.rank.size, width }: RankProps) {
  const theme = useTheme()
  const scale = Math.min(theme.textScale, textStyles.rank.maxScale ?? 1)
  const numeral = size * scale
  const slot = width ?? Math.round(numeral * 1.45)
  const value = rank.state === 'none' ? undefined : rank.value
  const color =
    rank.state === 'decided' && value !== undefined
      ? theme.colors.gold
      : theme.colors.inkSecondary
  const label =
    value === undefined
      ? 'まだ順位がありません'
      : rank.state === 'decided'
        ? `${value}位`
        : `${value}位、まだ決まっていません`
  const numeralStyle: TextStyle = {
    ...fontOf('latin', theme.platform),
    fontSize: numeral,
    lineHeight: numeral * 1.05,
    color,
    fontVariant: ['lining-nums'],
  }
  return (
    <View
      style={{
        width: slot,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'baseline',
        gap: unitGap(numeral),
        opacity: value === undefined ? noRankOpacity : 1,
      }}
      accessible
      accessibilityLabel={label}
    >
      {value === undefined ? (
        <NoRankFigure
          numeralStyle={numeralStyle}
          numeral={numeral}
          color={color}
        />
      ) : (
        <RNText allowFontScaling={false} style={numeralStyle}>
          {value}
        </RNText>
      )}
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
