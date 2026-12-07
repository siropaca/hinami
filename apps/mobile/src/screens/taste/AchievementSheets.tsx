import { phraseBreak, quietMotion, stampSize, textStyles } from '@hinami/design'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FadeIn } from '../../components/Motion'
import { Rule, useScreenWidth } from '../../components/Screen'
import { AchievementStamp } from '../../components/Stamp'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { DrawnStamp, useMeasuredWidth } from './parts'
import type {
  PrefectureFrameVM,
  PrefectureSheetVM,
  TierSheetVM,
  TierStageVM,
  UnearnedStyle,
} from './types'

/**
 * Width of a sheet's content (the OS sheet is as wide as the screen; the web stand-in is a
 * little narrower, which the 12 points cover).
 * @returns Width in points.
 */
function useSheetContentWidth(): number {
  const s = useSpace()
  return useScreenWidth() - s('space5') * 2 - 12
}

/**
 * The header of an achievement sheet: what is counted, the name, how it is counted.
 * @returns Header block.
 */
function SheetHeader({
  family,
  title,
  how,
  right,
}: {
  readonly family: string
  readonly title: string
  readonly how?: string
  readonly right?: string
}) {
  const s = useSpace()
  const scale = useTextScale()
  const width = useSheetContentWidth()
  return (
    <View style={{ gap: s('space1') }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text variant="caption" color="inkSecondary" style={{ flex: 1 }}>
          {`しるし · ${family}`}
        </Text>
        {right ? (
          <Text
            variant="caption"
            color="inkSecondary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {right}
          </Text>
        ) : null}
      </View>
      <Text variant="title" accessibilityRole="header">
        {phraseBreak(
          title,
          Math.floor(width / (textStyles.title.size * scale)),
        )}
      </Text>
      {how ? (
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space1') }}
        >
          {how}
        </Text>
      ) : null}
    </View>
  )
}

/** One stage frame: the stamp, its name, the condition, and the date or how far it has come. */
export function StageRow({
  stage,
  index,
  unearned,
}: {
  readonly stage: TierStageVM
  readonly index: number
  /** A stage not earned yet is pressed without ink (空押し, a design option to compare). */
  readonly unearned?: UnearnedStyle
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.6
  const sheetWidth = useSheetContentWidth()
  const textWidth = stacked
    ? sheetWidth
    : sheetWidth - stampSize.stampKindPage - s('space4')
  const pressed = stage.state === 'pressed'
  const label = [
    stage.title,
    stage.condition,
    pressed ? `${stage.status}に獲得しました` : stage.status,
  ]
    .filter(Boolean)
    .join('、')
  return (
    <FadeIn index={index}>
      <View
        accessible
        accessibilityLabel={label}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'center',
          gap: stacked ? s('space2') : s('space4'),
          paddingVertical: s('space3'),
        }}
      >
        <DrawnStamp
          stamp={stage.stamp}
          size={stampSize.stampKindPage}
          delay={quietMotion.enterMs + index * quietMotion.staggerMs}
          unearned={unearned}
        />
        <View style={{ flex: stacked ? undefined : 1, gap: 2 }}>
          <Text variant="name" color={pressed ? 'ink' : 'inkSecondary'}>
            {phraseBreak(
              stage.title,
              Math.floor(textWidth / (textStyles.name.size * scale)),
            )}
          </Text>
          <Text variant="footnote" color="inkSecondary">
            {stage.condition}
          </Text>
          {stage.status ? (
            <Text
              variant="caption"
              color={pressed ? 'ink' : 'inkSecondary'}
              style={{ marginTop: 2, fontVariant: ['tabular-nums'] }}
            >
              {stage.status}
            </Text>
          ) : null}
        </View>
      </View>
    </FadeIn>
  )
}

/** Props of TierSheet. */
export interface TierSheetProps {
  readonly vm: TierSheetVM
  /** The design option for stamps not earned yet (UnearnedStyle), as on the list. */
  readonly unearned?: UnearnedStyle
}

/**
 * 段ごとの枠: one achievement's stages from the lowest. Pressed stages carry their date; stages not
 * pressed yet say, as a milestone, when they will be pressed. The next stage draws its red ring
 * (none for drinks, which count 銘柄 and show no count), later stages stay as empty frames.
 */
export function TierSheet({ vm, unearned }: TierSheetProps) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: s('space5'),
        paddingTop: s('space6'),
        paddingBottom: insets.bottom + s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <SheetHeader family={vm.family} title={vm.title} how={vm.how} />
      <View style={{ marginTop: s('space4') }}>
        {vm.stages.map((st, i) => (
          <View key={st.n}>
            <Rule />
            <StageRow stage={st} index={i} unearned={unearned} />
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

/** One prefecture frame: the oval stamp and the name (and the date once pressed). */
function PrefectureFrame({
  frame,
  width,
  stamp,
  index,
  unearned,
}: {
  readonly frame: PrefectureFrameVM
  readonly width: number
  readonly stamp: number
  readonly index: number
  readonly unearned?: UnearnedStyle
}) {
  return (
    <FadeIn index={index}>
      <View
        accessible
        accessibilityLabel={frame.a11yLabel}
        style={{ width, alignItems: 'center', gap: 2 }}
      >
        <AchievementStamp
          shape={frame.stamp.shape}
          size={stamp}
          subject={frame.stamp.subject}
          date={frame.stamp.date}
          bottom={frame.stamp.bottom}
          tilt={frame.stamp.tilt}
          progressText=""
          unearned={unearned}
        />
        <Text
          variant="caption2"
          align="center"
          color={frame.pressed ? 'ink' : 'inkSecondary'}
        >
          {frame.name}
        </Text>
        {frame.date ? (
          <Text
            variant="caption2"
            align="center"
            color="inkSecondary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {frame.date}
          </Text>
        ) : null}
      </View>
    </FadeIn>
  )
}

/** Props of PrefectureSheet. */
export interface PrefectureSheetProps {
  readonly vm: PrefectureSheetVM
  /** The design option for stamps not earned yet (UnearnedStyle), as on the list. */
  readonly unearned?: UnearnedStyle
}

/**
 * 都道府県の 47 の枠: every prefecture from the north, by region, as frames to fill.
 * Not a history but a map of the lands still ahead (achievements.md "しるしの一覧").
 */
export function PrefectureSheet({ vm, unearned }: PrefectureSheetProps) {
  const s = useSpace()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const scale = useTextScale()
  const pad = s('space5')
  const [width, onLayout] = useMeasuredWidth(useScreenWidth() - pad * 2)
  const columns = scale >= 1.6 ? 3 : scale >= 1.3 ? 4 : 5
  const gap = s('space2')
  const cell = Math.floor((width - gap * (columns - 1)) / columns)
  const stamp = Math.min(cell - 6, 64)
  let index = 0
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: pad,
        paddingTop: s('space6'),
        paddingBottom: insets.bottom + s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <View onLayout={onLayout}>
        <SheetHeader
          family="都道府県"
          title={vm.title}
          how={vm.note}
          right={`${vm.visited}/47`}
        />
      </View>
      {vm.regions.map((r) => (
        <View key={r.name} style={{ marginTop: s('space6') }}>
          <View
            style={{
              borderBottomWidth: 1,
              borderBottomColor: colors.rule,
              paddingBottom: s('space1'),
              marginBottom: s('space3'),
            }}
          >
            <Text
              variant="caption"
              color="inkSecondary"
              accessibilityRole="header"
            >
              {r.name}
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              columnGap: gap,
              rowGap: s('space3'),
            }}
          >
            {r.frames.map((f) => {
              const i = index
              index += 1
              return (
                <PrefectureFrame
                  key={f.name}
                  frame={f}
                  width={cell}
                  stamp={stamp}
                  index={i}
                  unearned={unearned}
                />
              )
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  )
}
