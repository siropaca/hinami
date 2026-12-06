import { quietMotion, type TextStyleName, textStyles } from '@hinami/design'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { ButtonStack, PrimaryButton, TextLink } from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar } from '../../components/NavBar'
import { PlaceName } from '../../components/PlaceName'
import { Rank } from '../../components/Rank'
import { HeadingGroup, Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SettlingRank } from './parts'
import type { CompareSideVM, CompareVM, SettledRowVM } from './types'

/** Which side was chosen. */
export type CompareSide = 'subject' | 'opponent'

/** How long the chosen print sinks before the next opponent is laid (quiet motion). */
const leanMs = 240

/** The prints of the stage: as large as the height allows, within the thumb's reach. */
const squareMax = 300
const squareMin = 150

/** Room the floating close button takes beside the header (button, its margin, a gap). */
const closeRoom = 52

/** Props of CompareScreen. */
export interface CompareScreenProps {
  readonly vm: CompareVM
  /** やめる: the answers so far are kept. */
  readonly onClose?: () => void
  readonly onChoose?: (side: CompareSide) => void
  readonly onCannot?: () => void
  readonly onNext?: () => void
  /** The gold rank touches the paper (the route plays the selection haptic). */
  readonly onSettle?: () => void
}

/**
 * Line height of a text step at the current text size, with the step's cap.
 * @param name - Text step.
 * @param scale - Text scale.
 * @returns Height in points.
 */
function lineOf(name: TextStyleName, scale: number): number {
  const t = textStyles[name]
  return t.lineHeight * Math.min(scale, t.maxScale ?? scale)
}

/**
 * The size of the two prints: the height left on the device after the header, the words under
 * each print and the footer, shared by the two (about 250pt on a 6.3-inch iPhone, 280pt on a
 * 6.9-inch one). At large text it keeps a smaller print and lets the page scroll.
 * @returns Side of each square print in points.
 */
function useStageSquare(): number {
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const header =
    lineOf('caption', scale) + s('space1') + lineOf('heading', scale)
  const words = s('space2') + lineOf('name', scale) + lineOf('caption', scale)
  const footer = Math.max(44, lineOf('subhead', scale))
  const gaps = s('space5') + s('space4') + s('space3')
  const chrome = insets.top + s('space2') + insets.bottom + s('space2')
  const room = frame.height - chrome - header - footer - gaps - words * 2
  return Math.max(squareMin, Math.min(squareMax, width, Math.floor(room / 2)))
}

/**
 * The header of every state, set beside the floating close button: the kind and the feeling
 * the items share, then the question or what happened.
 * @returns Header block.
 */
function Header({
  kindName,
  tierLabel,
  children,
}: {
  readonly kindName: string
  readonly tierLabel: string
  readonly children: ReactNode
}) {
  const s = useSpace()
  return (
    <View style={{ marginRight: closeRoom, gap: s('space1') }}>
      <Text variant="caption" color="inkSecondary">
        {`${kindName} · 「${tierLabel}」の品どうし`}
      </Text>
      {children}
    </View>
  )
}

/** One side of the two choices: a large square print, then the name, where and when. */
function Choice({
  side,
  size,
  state,
  still,
  lean,
  onPress,
}: {
  readonly side: CompareSideVM
  readonly size: number
  readonly state: 'idle' | 'chosen' | 'other'
  /** The item being placed: it never fades or moves, only sinks when chosen. */
  readonly still?: boolean
  readonly lean: Animated.Value
  readonly onPress: () => void
}) {
  const { reduceMotion } = useTheme()
  const s = useSpace()
  const scale =
    reduceMotion || state !== 'chosen'
      ? 1
      : lean.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [1, quietMotion.pressScale, 1],
        })
  const opacity =
    state === 'other' && !still
      ? lean.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] })
      : 1
  return (
    <Animated.View style={{ width: size, opacity, transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        disabled={state !== 'idle'}
        accessibilityRole="button"
        accessibilityLabel={[side.name, side.place, side.date]
          .filter(Boolean)
          .join('、')}
        accessibilityHint="こちらのほうが好きなときに選びます"
        style={{ gap: s('space2') }}
      >
        <ItemThumb t={side.thumb} size={size} showKind />
        <View style={{ gap: 1 }}>
          <Text variant="name" numberOfLines={2}>
            {side.name}
          </Text>
          {side.place ? (
            <PlaceName
              name={side.place}
              rest={` · ${side.date}`}
              variant="caption"
              color="inkSecondary"
              numberOfLines={2}
            />
          ) : (
            <Text variant="caption" color="inkSecondary">
              {side.date}
            </Text>
          )}
        </View>
      </Pressable>
    </Animated.View>
  )
}

/**
 * The question: the two prints stacked in the lower part of the page, where the thumb reaches.
 * The item being placed stays still on top; only the opponent below changes, laid from just
 * above each time. A pale hint says about how many questions are left for this item.
 * @returns Question block.
 */
function Question({
  vm,
  onChoose,
  onCannot,
}: {
  readonly vm: Extract<CompareVM, { type: 'question' }>
  readonly onChoose?: (side: CompareSide) => void
  readonly onCannot?: () => void
}) {
  const { reduceMotion } = useTheme()
  const s = useSpace()
  const size = useStageSquare()
  const [chosen, setChosen] = useState<CompareSide>()
  const lean = useRef(new Animated.Value(0)).current
  // A new opponent: the answer is forgotten before the frame is drawn, so nothing flickers.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset for every new pair
  useLayoutEffect(() => {
    lean.setValue(0)
    setChosen(undefined)
  }, [vm.key])
  const choose = (side: CompareSide) => {
    if (chosen) return
    setChosen(side)
    Animated.timing(lean, {
      toValue: 1,
      duration: reduceMotion ? quietMotion.exitMs / 2 : leanMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => onChoose?.(side))
  }
  const stateOf = (side: CompareSide) =>
    chosen === undefined ? 'idle' : chosen === side ? 'chosen' : 'other'
  return (
    <View style={{ flex: 1 }}>
      <Header kindName={vm.kindName} tierLabel={vm.tierLabel}>
        <Text variant="heading" accessibilityRole="header">
          どちらのほうが好きですか
        </Text>
      </Header>
      {vm.notice ? (
        <FadeIn key={vm.notice} style={{ marginTop: s('space3') }}>
          <Text variant="footnote" color="inkSecondary">
            {vm.notice}
          </Text>
        </FadeIn>
      ) : null}
      <View
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: s('space4'),
          paddingTop: s('space5'),
          paddingBottom: s('space3'),
        }}
      >
        <Choice
          side={vm.subject}
          size={size}
          state={stateOf('subject')}
          still
          lean={lean}
          onPress={() => choose('subject')}
        />
        <FadeIn key={vm.key}>
          <Choice
            side={vm.opponent}
            size={size}
            state={stateOf('opponent')}
            lean={lean}
            onPress={() => choose('opponent')}
          />
        </FadeIn>
      </View>
      <View
        style={{
          minHeight: 44,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: s('space4'),
        }}
      >
        <Text
          variant="caption"
          color="inkSecondary"
          accessibilityLiveRegion="polite"
          style={{ opacity: 0.75 }}
        >
          {vm.hint}
        </Text>
        <TextLink variant="subhead" onPress={chosen ? undefined : onCannot}>
          比べられない
        </TextLink>
      </View>
    </View>
  )
}

/** One line of the tier after a place is decided; the new item's rank is pressed in gold. */
function SettledRow({
  row,
  from,
  index,
  onSettle,
}: {
  readonly row: SettledRowVM
  readonly from: SettledRowVM['rank']
  readonly index: number
  readonly onSettle?: () => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const rankSize = 34
  const rankWidth = 60
  return (
    <FadeIn index={index}>
      <View
        accessible
        accessibilityLabel={[
          `${row.rank.value ?? ''}位`,
          row.name,
          row.place,
          row.date,
        ]
          .filter(Boolean)
          .join('、')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          paddingVertical: s('space2'),
        }}
      >
        {row.isNew ? (
          <SettlingRank
            from={from}
            to={row.rank}
            size={rankSize}
            width={rankWidth}
            onSettle={onSettle}
          />
        ) : (
          <Rank rank={row.rank} size={rankSize} width={rankWidth} />
        )}
        <ItemThumb t={row.thumb} size={scale >= 1.6 ? 48 : 60} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="name" color={row.isNew ? 'ink' : 'inkSecondary'}>
            {row.name}
          </Text>
          {row.place ? (
            <PlaceName
              name={row.place}
              rest={` · ${row.date}`}
              variant="caption"
              color="inkSecondary"
            />
          ) : (
            <Text variant="caption" color="inkSecondary">
              {row.date}
            </Text>
          )}
        </View>
      </View>
    </FadeIn>
  )
}

/**
 * The moment a place is decided: the tier around the item, its rank pressed in gold. One ink
 * button goes on (続けて比べる) or ends (終える); stopping here is a quiet link.
 * @returns Settled block.
 */
function Settled({
  vm,
  onNext,
  onClose,
  onSettle,
}: {
  readonly vm: Extract<CompareVM, { type: 'settled' }>
  readonly onNext?: () => void
  readonly onClose?: () => void
  readonly onSettle?: () => void
}) {
  const s = useSpace()
  return (
    <View style={{ flex: 1 }}>
      <Header kindName={vm.kindName} tierLabel={vm.tierLabel}>
        <Text
          variant="heading"
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
        >
          {`${vm.name}の順位が決まりました`}
        </Text>
      </Header>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingVertical: s('space6'),
          gap: s('space1'),
        }}
      >
        {vm.rows.map((r, i) => (
          <SettledRow
            key={r.itemId}
            row={r}
            from={vm.from}
            index={i}
            onSettle={onSettle}
          />
        ))}
      </View>
      <ButtonStack
        secondary={vm.hasNext ? 'ここでやめる' : undefined}
        onSecondary={onClose}
      >
        {vm.hasNext ? (
          <PrimaryButton label="続けて比べる" onPress={onNext} />
        ) : (
          <PrimaryButton label="終える" onPress={onClose} />
        )}
      </ButtonStack>
    </View>
  )
}

/**
 * Nothing to compare, or everything compared in this sitting.
 * @returns Empty block.
 */
function Empty({
  vm,
  onClose,
}: {
  readonly vm: Extract<CompareVM, { type: 'empty' }>
  readonly onClose?: () => void
}) {
  const s = useSpace()
  const done = vm.reason === 'done'
  return (
    <FadeIn style={{ flex: 1 }}>
      <View style={{ flex: 1, gap: s('space3'), marginRight: closeRoom }}>
        <HeadingGroup>
          <Text variant="heading" accessibilityRole="header">
            {done ? '比べ終わりました' : 'いま比べられる品はありません'}
          </Text>
          <Text variant="body" color="inkSecondary">
            {done
              ? `${vm.kindName}の順位が整いました。気持ちを付けた品が増えたら、また比べられます。`
              : `同じ気持ちの${vm.kindName}が2品以上あると、どちらが好きかを比べて、順番を決められます。`}
          </Text>
        </HeadingGroup>
      </View>
      <PrimaryButton label="閉じる" onPress={onClose} />
    </FadeIn>
  )
}

/**
 * 比べる: the two-choice comparison inside one feeling. Each answer halves the places an item can
 * go to; when its place is decided, its rank is pressed in gold. 比べられない never asks that
 * pair again, and closing keeps every answer given so far.
 */
export function CompareScreen({
  vm,
  onClose,
  onChoose,
  onCannot,
  onNext,
  onSettle,
}: CompareScreenProps) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        topSpace={s('space2')}
        contentStyle={{
          flexGrow: 1,
          paddingBottom: insets.bottom + s('space2'),
        }}
      >
        {vm.type === 'question' ? (
          <Question
            key={vm.subject.itemId}
            vm={vm}
            onChoose={onChoose}
            onCannot={onCannot}
          />
        ) : vm.type === 'settled' ? (
          <Settled
            key={vm.key}
            vm={vm}
            onNext={onNext}
            onClose={onClose}
            onSettle={onSettle}
          />
        ) : (
          <Empty vm={vm} onClose={onClose} />
        )}
      </Screen>
    </View>
  )
}
