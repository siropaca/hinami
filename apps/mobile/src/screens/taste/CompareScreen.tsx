import {
  line,
  phraseBreak,
  quietMotion,
  radius,
  textStyles,
} from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  PrimaryButton,
  SecondaryButton,
  TextLink,
} from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { Rank } from '../../components/Rank'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SettlingRank } from './parts'
import type { CompareSideVM, CompareVM, SettledRowVM } from './types'

/** Which side was chosen. */
export type CompareSide = 'subject' | 'opponent'

/** How long the chosen print leans forward before the next pair (quiet motion). */
const leanMs = 240

/** Props of CompareScreen. */
export interface CompareScreenProps {
  readonly vm: CompareVM
  /** やめる: the answers so far are kept. */
  readonly onClose?: () => void
  readonly onChoose?: (side: CompareSide) => void
  readonly onCannot?: () => void
  readonly onNext?: () => void
  /** The rank starts turning gold (the route plays the selection haptic). */
  readonly onSettle?: () => void
}

/**
 * The line over the question: the kind and the feeling the two items share.
 * @returns Caption.
 */
function Context({
  kindName,
  tierLabel,
}: {
  readonly kindName: string
  readonly tierLabel: string
}) {
  return (
    <Text variant="caption" color="inkSecondary">
      {`${kindName} · 「${tierLabel}」の品どうし`}
    </Text>
  )
}

/** One side of the two choices: a large square print, the name, where and when. */
function Choice({
  side,
  width,
  state,
  lean,
  onPress,
}: {
  readonly side: CompareSideVM
  readonly width: number
  readonly state: 'idle' | 'chosen' | 'other'
  readonly lean: Animated.Value
  readonly onPress: () => void
}) {
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const textScale = useTextScale()
  const frame = 2
  const photo = width - (frame + 2) * 2
  const scale =
    reduceMotion || state === 'idle'
      ? 1
      : lean.interpolate({
          inputRange: [0, 1],
          outputRange: [1, state === 'chosen' ? 1.03 : 0.96],
        })
  const opacity =
    state === 'other'
      ? lean.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] })
      : 1
  return (
    <Animated.View style={{ width, opacity, transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        disabled={state !== 'idle'}
        accessibilityRole="button"
        accessibilityLabel={`${side.name}、${side.place}、${side.date}`}
        accessibilityHint="こちらのほうが好きなときに選びます"
        style={{ gap: s('space2') }}
      >
        <View
          style={{
            borderWidth: frame,
            borderColor: state === 'chosen' ? colors.gold : 'transparent',
            borderRadius: radius.radiusPhoto + 3,
            padding: 2,
          }}
        >
          <ItemThumb t={side.thumb} size={photo} showKind />
        </View>
        <View style={{ gap: 1, paddingHorizontal: 4 }}>
          <Text variant="name">
            {phraseBreak(
              side.name,
              Math.floor((width - 8) / (textStyles.name.size * textScale)),
            )}
          </Text>
          <Text variant="caption" color="inkSecondary">
            {side.place ? `${side.place} · ${side.date}` : side.date}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  )
}

/**
 * The question: two prints side by side on the comparison surface. The chosen one leans forward
 * while the other recedes, then the next pair slides in.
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
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const width = useContentWidth()
  const textScale = useTextScale()
  const [chosen, setChosen] = useState<CompareSide>()
  const lean = useRef(new Animated.Value(0)).current
  const enter = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: quietMotion.enterMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [enter])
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
  const gap = s('space3')
  const column = Math.floor((width - gap) / 2)
  const translateX = enter.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : 28, 0],
  })
  const stateOf = (side: CompareSide) =>
    chosen === undefined ? 'idle' : chosen === side ? 'chosen' : 'other'
  return (
    <View style={{ flex: 1 }}>
      <View>
        <Context kindName={vm.kindName} tierLabel={vm.tierLabel} />
        <Text
          variant="heading"
          accessibilityRole="header"
          style={{ marginTop: s('space1') }}
        >
          {phraseBreak(
            'どちらのほうが好きですか?',
            Math.floor(width / (textStyles.heading.size * textScale)),
          )}
        </Text>
        {vm.notice ? (
          <FadeIn style={{ marginTop: s('space3') }}>
            <Text variant="footnote" color="inkSecondary">
              {vm.notice}
            </Text>
          </FadeIn>
        ) : null}
      </View>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingVertical: s('space6'),
        }}
      >
        <View
          style={{
            paddingVertical: s('space5'),
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.rule,
          }}
        >
          <Animated.View
            style={{
              flexDirection: 'row',
              gap,
              opacity: enter,
              transform: [{ translateX }],
            }}
          >
            <Choice
              side={vm.subject}
              width={column}
              state={stateOf('subject')}
              lean={lean}
              onPress={() => choose('subject')}
            />
            <Choice
              side={vm.opponent}
              width={column}
              state={stateOf('opponent')}
              lean={lean}
              onPress={() => choose('opponent')}
            />
          </Animated.View>
        </View>
      </View>
      <View style={{ alignItems: 'center', gap: s('space4') }}>
        <TextLink variant="subhead" onPress={chosen ? undefined : onCannot}>
          比べられない
        </TextLink>
        <Text variant="footnote" color="inkSecondary" align="center">
          やめても、ここまでの答えは残ります。
        </Text>
      </View>
    </View>
  )
}

/** One line of the tier after a place is decided; the new item's rank turns gold. */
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
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const rankSize = 34
  const rankWidth = 60
  return (
    <FadeIn index={index}>
      <View
        accessible
        accessibilityLabel={`${row.rank.value ?? ''}位、${row.name}、${row.note}`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          paddingVertical: s('space2'),
          paddingLeft: s('space2'),
          borderLeftWidth: line.noteRule,
          borderLeftColor: row.isNew ? colors.gold : 'transparent',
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
          <Text variant="name">{row.name}</Text>
          <Text variant="caption" color="inkSecondary">
            {row.note}
          </Text>
        </View>
      </View>
    </FadeIn>
  )
}

/**
 * The moment a place is decided: the tier around the item, its rank settling into gold.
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
  const width = useContentWidth()
  const textScale = useTextScale()
  return (
    <View style={{ flex: 1 }}>
      <Context kindName={vm.kindName} tierLabel={vm.tierLabel} />
      <Text
        variant="heading"
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        style={{ marginTop: s('space1') }}
      >
        {phraseBreak(
          `${vm.name}の順位が決まりました`,
          Math.floor(width / (textStyles.heading.size * textScale)),
        )}
      </Text>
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
      <View style={{ gap: s('space3') }}>
        {vm.hasNext ? (
          <>
            <PrimaryButton label="続けて比べる" onPress={onNext} />
            <SecondaryButton label="ここでやめる" onPress={onClose} />
          </>
        ) : (
          <PrimaryButton label="終わる" onPress={onClose} />
        )}
      </View>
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
      <View style={{ flex: 1, gap: s('space3') }}>
        <Text variant="heading" accessibilityRole="header">
          {done ? '比べ終わりました' : 'いま比べられる品はありません'}
        </Text>
        <Text variant="body" color="inkSecondary">
          {done
            ? `${vm.kindName}の順位が整いました。気持ちを付けた品が増えたら、また比べられます。`
            : `同じ気持ちの${vm.kindName}が 2 品以上あると、どちらが好きかを比べて、順番を決められます。`}
        </Text>
      </View>
      <PrimaryButton label="閉じる" onPress={onClose} />
    </FadeIn>
  )
}

/**
 * 比べる: the two-choice comparison inside one feeling. Each answer halves the places an item can
 * go to; when its place is decided, its rank turns gold. 比べられない never asks that pair again,
 * and closing keeps every answer given so far.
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
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        topSpace={navBarHeight + s('space2')}
        contentStyle={{ flexGrow: 1 }}
      >
        {vm.type === 'question' ? (
          <Question
            key={vm.key}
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
