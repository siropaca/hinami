import { quietMotion, screenMargin } from '@hinami/design'
import { type Feeling, feelingLabel, feelingOrder } from '@hinami/domain'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import {
  ButtonStack,
  HeadAction,
  PrimaryButton,
} from '../../components/Controls'
import { FeelingStamp } from '../../components/FeelingStamp'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight, pageTopGap } from '../../components/NavBar'
import { useBottomEdge, useLaidOutHeight } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { PendingScreenProps } from './PendingScreen'
import type { PendingVM } from './types'

/*
 * 好みがまだの品 on the iPhone Duo opened like a book (direction.md "広い画面", 全面を覆う画面):
 * what is shown on the left page (the item's print, or the answered prints at the end) and what
 * is answered on the right page (the question and the four feeling stamps stacked under the right
 * thumb, or the way on). Nothing is placed on the fold. The iPhone layout (PendingScreen) is not
 * touched.
 */

/** The four stamps stacked on the right page stop at this width, so each stays a seal. */
const stackWidth = 240

/** The print never shrinks below this. */
const printMin = 120

/**
 * The top of a page's text: under the room of the navigation row, as the other pages of the
 * spread start.
 * @returns Points from the top of the page.
 */
function usePageTop(): number {
  const s = useSpace()
  return useSafeAreaInsets().top + navBarHeight + s(pageTopGap)
}

/**
 * A page of paper with the running head (柱) at its top: the kind and 好みがまだの品 on the
 * left page, あとで on the right.
 * @returns Page.
 */
function Page({
  head,
  children,
}: {
  readonly head?: ReactNode
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const top = usePageTop()
  const edge = useBottomEdge()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        paddingTop: top,
        paddingBottom: edge,
        paddingHorizontal: screenMargin,
      }}
    >
      <View
        style={{
          minHeight: 22,
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: s('space3'),
          marginBottom: s('space3'),
        }}
      >
        {head}
      </View>
      {children}
    </View>
  )
}

/**
 * The left page while asking: the item's print (or its slip) as large as the page allows,
 * pasted in the middle.
 * @returns Page.
 */
function PrintPage({
  vm,
}: {
  readonly vm: Extract<PendingVM, { type: 'question' }>
}) {
  const frame = useSafeAreaFrame()
  const [room, onRoom] = useLaidOutHeight()
  const size =
    room > 0
      ? Math.max(printMin, Math.min(frame.width - screenMargin * 2, room))
      : 0
  return (
    <Page
      head={
        <Text variant="caption" color="inkSecondary">
          {`${vm.kindName} · 好みがまだの品`}
        </Text>
      }
    >
      <View
        onLayout={onRoom}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {size > 0 ? (
          <FadeIn key={vm.key}>
            <ItemThumb t={vm.thumb} size={size} showKind />
          </FadeIn>
        ) : null}
      </View>
    </Page>
  )
}

/**
 * The four feeling stamps stacked, the strongest at the top, under the right thumb.
 * @returns Stamps.
 */
function FeelingStack({
  value,
  onChange,
}: {
  readonly value?: Feeling
  readonly onChange?: (f: Feeling) => void
}) {
  const s = useSpace()
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ width: '100%', maxWidth: stackWidth, gap: s('space3') }}
    >
      {feelingOrder.map((f) => (
        <FeelingStamp
          key={f}
          feeling={f}
          pressed={value === f}
          onPress={onChange ? () => onChange(f) : undefined}
        />
      ))}
    </View>
  )
}

/**
 * The right page while asking: the question and where and when at the top, the four stamps at
 * the bottom.
 * @returns Page.
 */
function AnswerPage({
  vm,
  onFeeling,
  onLater,
}: {
  readonly vm: Extract<PendingVM, { type: 'question' }>
  readonly onFeeling?: (f: Feeling) => void
  readonly onLater?: () => void
}) {
  const s = useSpace()
  const answered = vm.chosen !== undefined
  return (
    <Page
      head={
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <HeadAction
            label="あとで"
            onPress={answered ? undefined : onLater}
            hitSlop={{ top: 8, bottom: 20, left: 16, right: 16 }}
          />
        </View>
      }
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, gap: s('space6') }}
        showsVerticalScrollIndicator={false}
      >
        <FadeIn key={vm.key} style={{ gap: s('space1') }}>
          <Text variant="heading" accessibilityRole="header">
            {vm.question}
          </Text>
          <Text variant="footnote" color="inkSecondary">
            {vm.note}
          </Text>
        </FadeIn>
        <View style={{ flex: 1 }} />
        <FeelingStack
          value={vm.chosen}
          onChange={answered ? undefined : onFeeling}
        />
      </ScrollView>
    </Page>
  )
}

/**
 * The left page at the end: the prints answered, pasted with the stamps pressed on them.
 * @returns Page.
 */
function AnsweredPage({
  vm,
}: {
  readonly vm: Extract<PendingVM, { type: 'done' }>
}) {
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const [room, onRoom] = useLaidOutHeight()
  const gap = s('space5')
  const columns = vm.answered.length <= 1 ? 1 : 2
  const words = 64
  const width = frame.width - screenMargin * 2
  const size = Math.max(
    72,
    Math.floor(
      Math.min(
        (width - gap * (columns - 1)) / columns,
        room > 0
          ? room / Math.ceil(vm.answered.length / columns) - words - gap
          : width,
        columns === 1 ? 260 : width,
      ),
    ),
  )
  return (
    <Page
      head={
        <Text variant="caption" color="inkSecondary">
          {`${vm.kindName} · 好みがまだの品`}
        </Text>
      }
    >
      <View
        onLayout={onRoom}
        style={{
          flex: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignContent: 'center',
          justifyContent: 'center',
          columnGap: gap,
          rowGap: gap,
        }}
      >
        {room > 0
          ? vm.answered.map((a, i) => (
              <FadeIn key={a.itemId} index={i}>
                <View
                  accessible
                  accessibilityLabel={`${a.name}、${a.note}、${feelingLabel[a.feeling]}`}
                  style={{ width: size, gap: s('space2') }}
                >
                  <View>
                    <ItemThumb t={a.thumb} size={size} />
                    <View
                      style={{
                        position: 'absolute',
                        right: s('space2'),
                        bottom: s('space2'),
                      }}
                    >
                      <FeelingStamp feeling={a.feeling} pressed static />
                    </View>
                  </View>
                  <View style={{ gap: 1 }}>
                    <Text variant="nameSmall" numberOfLines={2}>
                      {a.name}
                    </Text>
                    <Text
                      variant="caption"
                      color="inkSecondary"
                      numberOfLines={1}
                    >
                      {a.note}
                    </Text>
                  </View>
                </View>
              </FadeIn>
            ))
          : null}
      </View>
    </Page>
  )
}

/**
 * The right page at the end: what happened, and the way on to 比べる at the bottom.
 * @returns Page.
 */
function WayOnPage({
  vm,
  onCompare,
  onDone,
}: {
  readonly vm: Extract<PendingVM, { type: 'done' }>
  readonly onCompare?: () => void
  readonly onDone?: () => void
}) {
  const s = useSpace()
  const any = vm.answered.length > 0
  const heading = any ? '好みを付けました' : 'いま付ける品はありません'
  const body = any
    ? '好みを付けた品は、種類ごとの順位に加わりました。'
    : vm.skipped
      ? 'あとにした品は、記録してから7日のあいだ、このページから続けて付けられます。'
      : 'この7日に記録した品には、どれも好みが付いています。'
  return (
    <Page>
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
            あとにした品は、記録してから7日のあいだ、このページから続けて付けられます。
          </Text>
        ) : null}
      </FadeIn>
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
    </Page>
  )
}

/**
 * 好みがまだの品 laid across the spread, covering both pages: the print on the left page, the
 * question and the four stamps on the right, × at the top of the side band. Only drawn on a
 * screen opened like a book.
 */
export function PendingSpread({
  vm,
  onClose,
  onFeeling,
  onLater,
  onCompare,
  onDone,
}: PendingScreenProps) {
  return (
    <Spread
      left={
        vm.type === 'question' ? (
          <PrintPage vm={vm} />
        ) : (
          <AnsweredPage vm={vm} />
        )
      }
      right={
        <View style={{ flex: 1 }}>
          <NavBar onClose={onClose} />
          {vm.type === 'question' ? (
            <AnswerPage vm={vm} onFeeling={onFeeling} onLater={onLater} />
          ) : (
            <WayOnPage vm={vm} onCompare={onCompare} onDone={onDone} />
          )}
        </View>
      }
    />
  )
}
