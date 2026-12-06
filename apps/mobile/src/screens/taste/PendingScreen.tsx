import { phraseBreak, quietMotion, textStyles } from '@hinami/design'
import { type Feeling, feelingLabel } from '@hinami/domain'
import { View } from 'react-native'
import {
  ButtonStack,
  HeadAction,
  PrimaryButton,
} from '../../components/Controls'
import { FeelingRow, FeelingStamp } from '../../components/FeelingStamp'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { PlaceName } from '../../components/PlaceName'
import { Rule, Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import type { PendingVM } from './types'

/** Props of PendingScreen. */
export interface PendingScreenProps {
  readonly vm: PendingVM
  readonly onClose?: () => void
  readonly onFeeling?: (feeling: Feeling) => void
  /** Leave this item for later (it stays on the page for its 7 days). */
  readonly onLater?: () => void
  readonly onCompare?: () => void
  readonly onDone?: () => void
}

/**
 * One item waiting for a feeling: the square print, the question, the four feeling stamps.
 * @returns Question block.
 */
function Question({
  vm,
  onFeeling,
}: {
  readonly vm: Extract<PendingVM, { type: 'question' }>
  readonly onFeeling?: (feeling: Feeling) => void
}) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  const answered = vm.chosen !== undefined
  return (
    <FadeIn style={{ flex: 1 }}>
      <View style={{ flex: 1, gap: s('space5') }}>
        <ItemThumb
          t={vm.thumb}
          size={scale >= 1.6 ? Math.round(width * 0.6) : width}
          showKind
        />
        <View style={{ gap: s('space1') }}>
          <Text variant="heading" accessibilityRole="header">
            {phraseBreak(
              vm.question,
              Math.floor(width / (textStyles.heading.size * scale)),
            )}
          </Text>
          {vm.place ? (
            <PlaceName
              name={vm.place}
              rest={` · ${vm.date}`}
              variant="footnote"
              color="inkSecondary"
            />
          ) : (
            <Text variant="footnote" color="inkSecondary">
              {vm.date}
            </Text>
          )}
        </View>
      </View>
      <View style={{ paddingTop: s('space6') }}>
        <FeelingRow
          value={vm.chosen}
          onChange={answered ? undefined : onFeeling}
        />
      </View>
    </FadeIn>
  )
}

/**
 * The end: what was answered, pressed as feeling stamps, and the way on to 比べる.
 * @returns Done block.
 */
function Done({
  vm,
  onCompare,
  onDone,
}: {
  readonly vm: Extract<PendingVM, { type: 'done' }>
  readonly onCompare?: () => void
  readonly onDone?: () => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  const any = vm.answered.length > 0
  const heading = any ? '気持ちを付けました' : 'いま付ける品はありません'
  const body = any
    ? '付けた品は、自分の順位のその気持ちの段に入りました。'
    : vm.skipped
      ? 'あとにした品は、残してから7日のあいだ、このページから続けて付けられます。'
      : 'この7日に残した品には、どれも気持ちが付いています。'
  return (
    <View style={{ flex: 1 }}>
      <FadeIn style={{ gap: s('space2') }}>
        <Text
          variant="heading"
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
        >
          {heading}
        </Text>
        <Text variant="body" color="inkSecondary">
          {body}
        </Text>
        {any && vm.skipped ? (
          <Text variant="footnote" color="inkSecondary">
            あとにした品は、残してから7日のあいだ、このページから続けて付けられます。
          </Text>
        ) : null}
      </FadeIn>
      {any ? (
        <View style={{ marginTop: s('space5') }}>
          {vm.answered.map((a, i) => (
            <FadeIn key={a.itemId} index={i + 1}>
              <Rule />
              <View
                accessible
                accessibilityLabel={[
                  a.name,
                  a.place,
                  a.date,
                  feelingLabel[a.feeling],
                ]
                  .filter(Boolean)
                  .join('、')}
                style={{
                  flexDirection: stacked ? 'column' : 'row',
                  alignItems: stacked ? 'flex-start' : 'center',
                  gap: s('space3'),
                  paddingVertical: s('space3'),
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: s('space3'),
                    flex: stacked ? undefined : 1,
                  }}
                >
                  <ItemThumb t={a.thumb} size={46} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text variant="name">{a.name}</Text>
                    {a.place ? (
                      <PlaceName
                        name={a.place}
                        rest={` · ${a.date}`}
                        variant="caption"
                        color="inkSecondary"
                      />
                    ) : (
                      <Text variant="caption" color="inkSecondary">
                        {a.date}
                      </Text>
                    )}
                  </View>
                </View>
                <FeelingStamp feeling={a.feeling} pressed static />
              </View>
            </FadeIn>
          ))}
          <Rule />
        </View>
      ) : null}
      <View style={{ flex: 1, minHeight: s('space8') }} />
      <FadeIn index={vm.answered.length + 1} delay={quietMotion.staggerMs}>
        <ButtonStack
          secondary={vm.canCompare ? 'ページに戻る' : undefined}
          onSecondary={onDone}
        >
          {vm.canCompare ? (
            <PrimaryButton label="続けて比べる" onPress={onCompare} />
          ) : (
            <PrimaryButton label="ページに戻る" onPress={onDone} />
          )}
        </ButtonStack>
      </FadeIn>
    </View>
  )
}

/**
 * 気持ちがまだの品: the kind's items from the last 7 days, answered one after another. No counts
 * are shown, so nothing piles up as a duty; skipping leaves an item on the page for its 7 days.
 */
export function PendingScreen({
  vm,
  onClose,
  onFeeling,
  onLater,
  onCompare,
  onDone,
}: PendingScreenProps) {
  const s = useSpace()
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        // Keep the running head 16pt or more below the × so あとで and 閉じる never overlap.
        topSpace={navBarHeight + s('space4')}
        contentStyle={{ flexGrow: 1 }}
      >
        {/* The running head (柱), as on the cards of 日々: あとで at its right, away from the
            feeling stamps so it is not pressed while answering. */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: s('space3'),
            marginBottom: s('space3'),
          }}
        >
          <Text
            variant="caption"
            color="inkSecondary"
            style={{ flexShrink: 1 }}
          >
            {`${vm.kindName} · 気持ちがまだの品`}
          </Text>
          {vm.type === 'question' ? (
            <HeadAction
              label="あとで"
              onPress={vm.chosen === undefined ? onLater : undefined}
              hitSlop={{ top: 8, bottom: 20, left: 16, right: 16 }}
            />
          ) : null}
        </View>
        {vm.type === 'question' ? (
          <Question key={vm.key} vm={vm} onFeeling={onFeeling} />
        ) : (
          <Done vm={vm} onCompare={onCompare} onDone={onDone} />
        )}
      </Screen>
    </View>
  )
}
