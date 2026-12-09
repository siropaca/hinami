import { quietMotion, screenMargin } from '@hinami/design'
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { ButtonStack, PrimaryButton, TextLink } from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight, pageTopGap } from '../../components/NavBar'
import { useFold, useSideBand } from '../../components/PhoneFrame'
import { PhotoCorners } from '../../components/PhotoCorners'
import {
  HeadingGroup,
  useBottomEdge,
  useLaidOutHeight,
} from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { lineHeightOf, Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import {
  type CompareScreenProps,
  type CompareSide,
  SettledRow,
} from './CompareScreen'
import type { CompareSideVM, CompareVM } from './types'

/*
 * 比べる on the iPhone Duo opened like a book (direction.md "広い画面", 全面を覆う画面): the two
 * prints face each other, the item being placed pasted on the left page and its opponent on the
 * right page, so the fold itself is the line between the two answers. Each page is pressed whole
 * (but for 24pt beside the fold); the pressed page takes an ink seal, and only the opponent's
 * page turns to the next opponent, as the item being placed stays still on the iPhone. The
 * iPhone layout (CompareScreen) is not touched.
 */

/** No answer is taken this close to the fold, so a thumb on the binding presses neither page. */
const foldGuard = 24

/** The prints never shrink below this. */
const printMin = 96

/** Lines the words under a print may take (the name, then where and when). */
const nameLines = 2
const noteLines = 2

/** How long the seal stays in view before the next opponent is laid. */
const sealHoldMs = 420

/** The seal pressed on the chosen page: larger than a feeling stamp, as it is pressed by hand. */
const seal = {
  outerStroke: 2.5,
  innerStroke: 1,
  innerInset: 3,
  radius: 4,
  paddingVertical: 6,
  paddingHorizontal: 14,
} as const

/** Props of CompareSpread. */
export interface CompareSpreadProps extends CompareScreenProps {
  /** The page just pressed: its seal shows (the gallery draws the moment after an answer). */
  readonly chosen?: CompareSide
}

/** Where the two facing prints go: the same place on both pages. */
interface Facing {
  /** From the top of the page to the print. */
  readonly top: number
  /** Side of each square print. */
  readonly size: number
}

/**
 * Fits the facing prints between the heading at the top of the left page and the answers at the
 * bottom of the right page, as large as both pages allow, at the same height on each page.
 * @param header - Height of the heading block on the left page.
 * @param actions - Height of what stands at the bottom of the right page.
 * @returns The place of the prints (undefined until both are laid out).
 */
function useFacing(header: number, actions: number): Facing | undefined {
  const s = useSpace()
  const scale = useTextScale()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const edge = useBottomEdge()
  const fold = useFold()
  const band = useSideBand()
  if (header === 0 || actions === 0 || fold?.axis !== 'vertical')
    return undefined
  const end = band ? band.left : frame.width
  const narrowest = Math.min(fold.start, end - fold.start - fold.width)
  const words =
    s('space2') +
    1 +
    lineHeightOf('name', scale) * nameLines +
    lineHeightOf('caption', scale) * noteLines
  const regionTop =
    insets.top + navBarHeight + s(pageTopGap) + header + s('space6')
  const regionBottom = frame.height - edge - actions - s('space4')
  const room = regionBottom - regionTop
  const size = Math.max(
    printMin,
    Math.floor(Math.min(narrowest - screenMargin * 2, room - words)),
  )
  return {
    top: regionTop + Math.max(0, (room - size - words) / 2),
    size,
  }
}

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
 * One page of the spread, the whole of it an answer when `answer` is given (but for the strip
 * beside the fold).
 * @returns Page.
 */
function FacingPage({
  side,
  answer,
  children,
}: {
  readonly side: 'left' | 'right'
  readonly answer?: {
    readonly label: string
    readonly disabled: boolean
    readonly onPress: () => void
  }
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      {answer ? (
        <Pressable
          onPress={answer.onPress}
          disabled={answer.disabled}
          accessibilityRole="button"
          accessibilityLabel={answer.label}
          accessibilityHint="こちらのほうが好きなときに選びます"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: side === 'right' ? foldGuard : 0,
            right: side === 'left' ? foldGuard : 0,
          }}
        />
      ) : null}
      <View pointerEvents="box-none" style={{ flex: 1 }}>
        {children}
      </View>
    </View>
  )
}

/**
 * The ink seal pressed on the page that was chosen: a square seal drawn as the feeling stamps
 * are (two frames, mincho), filled with ink, reading こちら. It is pressed in (a little larger, then down) as a seal is.
 * @returns Seal.
 */
function ChoiceSeal() {
  const { colors, reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.stampInkMs,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start()
  }, [v])
  const scale = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 1 : 1.18, 1],
  })
  return (
    <Animated.View
      accessible
      accessibilityLabel="選択しました"
      accessibilityLiveRegion="polite"
      style={{ opacity: v, transform: [{ scale }] }}
    >
      <View
        style={{
          borderWidth: seal.outerStroke,
          borderColor: colors.ink,
          borderRadius: seal.radius,
          backgroundColor: colors.ink,
          padding: seal.innerInset - seal.innerStroke,
        }}
      >
        <View
          style={{
            borderWidth: seal.innerStroke,
            borderColor: colors.paper,
            borderRadius: seal.radius - 1.5,
            paddingVertical: seal.paddingVertical,
            paddingHorizontal: seal.paddingHorizontal,
          }}
        >
          <Text
            variant="heading"
            color={colors.paper}
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={{ letterSpacing: 2 }}
          >
            こちら
          </Text>
        </View>
      </View>
    </Animated.View>
  )
}

/**
 * A print pasted on its page, centered, with its name and where and when under it; the seal is
 * pressed on its lower right when the page was chosen.
 * @returns Print block (VoiceOver reads the page's answer instead).
 */
function PastedPrint({
  item,
  facing,
  chosen,
}: {
  readonly item: CompareSideVM
  readonly facing: Facing
  readonly chosen: boolean
}) {
  const s = useSpace()
  const frame = useSafeAreaFrame()
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: facing.top,
        left: Math.round((frame.width - facing.size) / 2),
        width: facing.size,
        gap: s('space2'),
      }}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ gap: s('space2') }}
      >
        <ItemThumb t={item.thumb} size={facing.size} showKind />
        <View style={{ gap: 1 }}>
          <Text variant="name" numberOfLines={nameLines}>
            {item.name}
          </Text>
          <Text
            variant="caption"
            color="inkSecondary"
            numberOfLines={noteLines}
          >
            {item.place ? `${item.place} · ${item.date}` : item.date}
          </Text>
        </View>
      </View>
      {chosen ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: facing.size,
            height: facing.size,
            padding: s('space4'),
            alignItems: 'flex-end',
            justifyContent: 'flex-end',
          }}
        >
          <ChoiceSeal />
        </View>
      ) : null}
    </View>
  )
}

/**
 * The opponent's page turning to the next opponent: it swings in from the fold, as a page of a
 * book turns over (it fades in with Reduce Motion).
 * @returns Page content.
 */
function TurnIn({ children }: { readonly children: ReactNode }) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.slideMs + 80,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [v])
  const scaleX = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 1 : 0.04, 1],
  })
  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        inset: 0,
        opacity: v,
        transform: [{ scaleX }],
        transformOrigin: 'left',
      }}
    >
      {children}
    </Animated.View>
  )
}

/**
 * The words at the top of the left page: the kind and the feeling the items share, then the
 * question or what happened.
 * @returns Heading block.
 */
function LeftHeading({
  kindName,
  tierLabel,
  onLayout,
  children,
}: {
  readonly kindName: string
  readonly tierLabel?: string
  readonly onLayout: ReturnType<typeof useLaidOutHeight>[1]
  readonly children: ReactNode
}) {
  const s = useSpace()
  const top = usePageTop()
  return (
    <View
      onLayout={onLayout}
      pointerEvents="none"
      style={{
        position: 'absolute',
        top,
        left: screenMargin,
        right: screenMargin + foldGuard,
        gap: s('space1'),
      }}
    >
      <Text variant="caption" color="inkSecondary">
        {tierLabel ? `${kindName} · 「${tierLabel}」の品どうし` : kindName}
      </Text>
      {children}
    </View>
  )
}

/**
 * What stands at the bottom of the right page, under the right thumb.
 * @returns Bottom block.
 */
function RightFoot({
  onLayout,
  children,
}: {
  readonly onLayout: ReturnType<typeof useLaidOutHeight>[1]
  readonly children: ReactNode
}) {
  const edge = useBottomEdge()
  return (
    <View
      onLayout={onLayout}
      style={{
        position: 'absolute',
        left: screenMargin + foldGuard,
        right: screenMargin,
        bottom: edge,
      }}
    >
      {children}
    </View>
  )
}

/**
 * The question on the spread: the item being placed on the left page, its opponent on the
 * right, each page an answer.
 * @returns Spread.
 */
function QuestionSpread({
  vm,
  chosen: shown,
  onClose,
  onChoose,
  onCannot,
}: CompareSpreadProps & {
  readonly vm: Extract<CompareVM, { type: 'question' }>
}) {
  const s = useSpace()
  const [header, onHeader] = useLaidOutHeight()
  const [actions, onActions] = useLaidOutHeight()
  const fitted = useFacing(header, actions)
  // The prints keep their size while the opponents change (a note that came with the first
  // question goes away and leaves more room): only a smaller room is followed.
  const kept = useRef<Facing>(undefined)
  if (fitted && (!kept.current || fitted.size < kept.current.size))
    kept.current = fitted
  const facing = kept.current
  const [chosen, setChosen] = useState<CompareSide | undefined>(shown)
  // A new opponent: the seal goes before the frame is drawn, so nothing flickers.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset for every new pair
  useLayoutEffect(() => {
    setChosen(shown)
  }, [vm.key])
  const choose = (side: CompareSide) => {
    if (chosen) return
    setChosen(side)
    setTimeout(() => onChoose?.(side), quietMotion.stampInkMs + sealHoldMs)
  }
  const labelOf = (item: CompareSideVM) =>
    [item.name, item.place, item.date].filter(Boolean).join('、')
  return (
    <Spread
      left={
        <FacingPage
          side="left"
          answer={{
            label: labelOf(vm.subject),
            disabled: chosen !== undefined,
            onPress: () => choose('subject'),
          }}
        >
          <LeftHeading
            kindName={vm.kindName}
            tierLabel={vm.tierLabel}
            onLayout={onHeader}
          >
            <Text variant="heading" accessibilityRole="header">
              どちらのほうが好きですか？
            </Text>
            <Text
              variant="caption"
              color="inkSecondary"
              accessibilityLiveRegion="polite"
              style={{ opacity: 0.75, marginTop: s('space1') }}
            >
              {vm.notice ? `${vm.notice} ${vm.hint}` : vm.hint}
            </Text>
          </LeftHeading>
          {facing ? (
            <PastedPrint
              item={vm.subject}
              facing={facing}
              chosen={chosen === 'subject'}
            />
          ) : null}
        </FacingPage>
      }
      right={
        <FacingPage
          side="right"
          answer={{
            label: labelOf(vm.opponent),
            disabled: chosen !== undefined,
            onPress: () => choose('opponent'),
          }}
        >
          <NavBar onClose={onClose} />
          {facing ? (
            <TurnIn key={vm.key}>
              <PastedPrint
                item={vm.opponent}
                facing={facing}
                chosen={chosen === 'opponent'}
              />
            </TurnIn>
          ) : null}
          <RightFoot onLayout={onActions}>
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
              <TextLink
                variant="subhead"
                onPress={chosen ? undefined : onCannot}
              >
                比べられない
              </TextLink>
              <TextLink variant="subhead" onPress={onClose}>
                ここでやめる
              </TextLink>
            </View>
          </RightFoot>
        </FacingPage>
      }
    />
  )
}

/**
 * A place just decided: the item pasted on the left page under the words, and on the right the
 * tier around it with its rank pressed in gold, then the way on.
 * @returns Spread.
 */
function SettledSpread({
  vm,
  onClose,
  onNext,
  onSettle,
}: CompareSpreadProps & {
  readonly vm: Extract<CompareVM, { type: 'settled' }>
}) {
  const s = useSpace()
  const top = usePageTop()
  const edge = useBottomEdge()
  const [header, onHeader] = useLaidOutHeight()
  const [actions, onActions] = useLaidOutHeight()
  const facing = useFacing(header, actions)
  const placed = vm.rows.find((r) => r.isNew)
  return (
    <Spread
      left={
        <FacingPage side="left">
          <LeftHeading
            kindName={vm.kindName}
            tierLabel={vm.tierLabel}
            onLayout={onHeader}
          >
            <Text
              variant="heading"
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
            >
              {`${vm.name}の順位が決まりました`}
            </Text>
          </LeftHeading>
          {facing && placed ? (
            <PastedPrint
              item={{
                itemId: placed.itemId,
                name: placed.name,
                place: '',
                date: placed.note,
                thumb: placed.thumb,
              }}
              facing={facing}
              chosen={false}
            />
          ) : null}
        </FacingPage>
      }
      right={
        <FacingPage side="right">
          <NavBar onClose={onClose} />
          <ScrollView
            style={{
              position: 'absolute',
              top,
              left: screenMargin + foldGuard,
              right: screenMargin,
              bottom: actions + edge + s('space4'),
            }}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              gap: s('space1'),
            }}
            showsVerticalScrollIndicator={false}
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
          </ScrollView>
          <RightFoot onLayout={onActions}>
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
          </RightFoot>
        </FacingPage>
      }
    />
  )
}

/**
 * The empty place of one print, centered on its page: photo corners waiting for a print.
 * @returns Photo corners, or nothing until the pages are laid out.
 */
function EmptyPlace({ facing }: { readonly facing?: Facing }) {
  const page = useSafeAreaFrame()
  if (!facing) return null
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: facing.top,
        left: Math.round((page.width - facing.size) / 2),
      }}
    >
      <PhotoCorners size={facing.size} />
    </View>
  )
}

/**
 * Nothing to compare (or all compared): the two places a pair would be pasted wait empty, with
 * photo corners, facing each other, and the words say when they fill.
 * @returns Spread.
 */
function EmptySpread({
  vm,
  onClose,
}: CompareSpreadProps & {
  readonly vm: Extract<CompareVM, { type: 'empty' }>
}) {
  const [header, onHeader] = useLaidOutHeight()
  const [actions, onActions] = useLaidOutHeight()
  const facing = useFacing(header, actions)
  const done = vm.reason === 'done'
  return (
    <Spread
      left={
        <FacingPage side="left">
          <LeftHeading kindName={vm.kindName} onLayout={onHeader}>
            <FadeIn>
              <HeadingGroup>
                <Text variant="heading" accessibilityRole="header">
                  {done ? '比べ終わりました' : 'いま比べられる品はありません'}
                </Text>
                <Text variant="body" color="inkSecondary">
                  {done
                    ? `${vm.kindName}の順位が整いました。好みを付けた品が増えたら、また比べられます。`
                    : `好みが同じ${vm.kindName}が2品以上あると、どちらが好きかを比べて、順番を決められます。`}
                </Text>
              </HeadingGroup>
            </FadeIn>
          </LeftHeading>
          <EmptyPlace facing={facing} />
        </FacingPage>
      }
      right={
        <FacingPage side="right">
          <NavBar onClose={onClose} />
          <EmptyPlace facing={facing} />
          <RightFoot onLayout={onActions}>
            <PrimaryButton label="閉じる" onPress={onClose} />
          </RightFoot>
        </FacingPage>
      }
    />
  )
}

/**
 * 比べる laid across the spread: a question, a place just decided, or nothing to compare. Only
 * drawn on a screen opened like a book (CompareScreen hands over to it there).
 */
export function CompareSpread(props: CompareSpreadProps) {
  const { vm } = props
  if (vm.type === 'question')
    return <QuestionSpread key={vm.subject.itemId} {...props} vm={vm} />
  if (vm.type === 'settled')
    return <SettledSpread key={vm.key} {...props} vm={vm} />
  return <EmptySpread {...props} vm={vm} />
}
