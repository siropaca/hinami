import { paletteFor, radius } from '@hinami/design'
import { type ReactNode, useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ButtonStack,
  PrimaryButton,
  SecondaryButton,
} from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import {
  NavBar,
  pageTopGap,
  useNavBarSpace,
  useTitleUnderRow,
} from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { bottomEdge, Screen, useContentWidth } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SealJoin } from './FriendSeal'
import { QrCode } from './QrCode'
import { ShareAsk } from './ShareAsk'
import type { QrShowVM, ShareChoice } from './types'

/** Props of QrShowScreen. */
export interface QrShowScreenProps {
  readonly vm: QrShowVM
  /** Back to the page it was opened from (戻る, and 完了 once someone read the code). */
  readonly onBack?: () => void
  readonly onScan?: () => void
  /** After someone connected: show a fresh code for the next person. */
  readonly onShowAgain?: () => void
  /** The answer to the question after becoming friends. */
  readonly onShare?: (choice: ShareChoice) => void
  /** Draw the code band by band, and the seal joining (off in the gallery's still frames). */
  readonly animate?: boolean
  /** Mock only: pressing the code stands in for a friend reading it. */
  readonly onCodePress?: () => void
}

/**
 * Formats seconds as m:ss.
 * @param sec - Seconds.
 * @returns 4:32
 */
function clock(sec: number): string {
  const m = Math.floor(sec / 60)
  return `${m}:${String(Math.max(0, sec % 60)).padStart(2, '0')}`
}

/**
 * The page's title, at its head and in the row once it has scrolled away: what the page is for,
 * not the means. The friend list's section and the friends tab's button say the same (2026-12-12,
 * the maker: 「コードを見せるはセンスがない。友達を追加とかがいいと思う」).
 */
const pageTitleText = '友だちを追加'

/**
 * QR コードを見せる: the code to be read in person. Showing it is the request; the friend who
 * reads it and presses 友だちになる accepts. The code changes every time and expires in a few
 * minutes, so a screenshot that travels cannot bring strangers in. A page of the friends tab, not
 * a modal: 戻る at the top left and the page's title under it, as the friend list it is opened
 * from (2026-12-12, the maker: 「このページはバツじゃなくてページとして扱い戻るにして」).
 */
export function QrShowScreen({
  vm,
  onBack,
  onScan,
  onShowAgain,
  onShare,
  animate = true,
  onCodePress,
}: QrShowScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        scrolledTitle={{ text: pageTitleText, shown: pageTitle.under }}
      />
      <Screen
        bar
        onScroll={pageTitle.onScroll}
        contentStyle={vm.connected ? { flexGrow: 1 } : undefined}
      >
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          onLayout={pageTitle.onTitleLayout}
        >
          {pageTitleText}
        </Text>
        {vm.connected ? (
          <Connected
            vm={vm}
            onDone={onBack}
            onShowAgain={onShowAgain}
            onShare={onShare}
            meet={
              vm.seal ? (
                <SealJoin
                  seal={vm.seal}
                  size={friendSealJoinSize}
                  animate={animate}
                />
              ) : null
            }
          />
        ) : (
          <View style={{ alignItems: 'center', marginTop: s('space6') }}>
            <CodeCard
              vm={vm}
              card={Math.min(width, 300)}
              animate={animate}
              onCodePress={onCodePress}
            />
            <Text
              variant="body"
              color="inkSecondary"
              align="center"
              style={{ marginTop: s('space6') }}
            >
              {howToRead}
            </Text>
            <View
              style={{
                marginTop: s('space8'),
                alignSelf: 'stretch',
                gap: s('space4'),
                alignItems: 'center',
              }}
            >
              <View style={{ alignSelf: 'stretch' }}>
                <SecondaryButton label="読み取る側になる" onPress={onScan} />
              </View>
            </View>
          </View>
        )}
      </Screen>
    </View>
  )
}

/** How the code is read, said under it (or beside it on a spread). */
const howToRead =
  '会っている友だちに、HINAMI で読み取ってもらってください。読み取った人が「友だちになる」を押すと、その場で友だちになります。'

/**
 * The code with the user's name over it, the time left under it, and when it changes.
 * @returns The code, centered in its column.
 */
function CodeCard({
  vm,
  card,
  animate,
  onCodePress,
}: {
  readonly vm: QrShowVM
  /** Width of the paper the code is printed on. */
  readonly card: number
  readonly animate: boolean
  readonly onCodePress?: () => void
}) {
  const { colors, highContrast } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const light = paletteFor('light', highContrast)
  return (
    <>
      <View
        style={{
          flexDirection: scale >= 1.3 ? 'column' : 'row',
          alignItems: 'center',
          gap: s('space3'),
        }}
      >
        <PersonMark size={40} />
        <Text
          variant="title"
          align="center"
          accessibilityLabel={`${vm.myName}の QR コード`}
        >
          {vm.myName}
        </Text>
      </View>
      <Pressable
        onPress={onCodePress}
        disabled={!onCodePress}
        accessible={false}
        style={{
          marginTop: s('space6'),
          padding: s('space3'),
          backgroundColor: light.paper,
          borderRadius: radius.radiusSlip,
          borderWidth: 1,
          borderColor: colors.rule,
        }}
      >
        <QrCode
          seed={vm.seed}
          size={card - s('space3') * 2}
          animate={animate}
        />
      </Pressable>
      <TimeLeft
        width={card}
        remaining={vm.remainingSec}
        total={vm.totalSec}
        animate={animate}
      />
      <Text
        variant="caption"
        color="inkSecondary"
        align="center"
        style={{ marginTop: s('space2'), fontVariant: ['tabular-nums'] }}
        accessibilityLiveRegion="none"
      >
        {`あと${clock(vm.remainingSec)}で、新しい QR コードに替わります`}
      </Text>
    </>
  )
}

/** The largest the code's paper grows on a page of a spread. */
const spreadCardMax = 360

/**
 * QR コードを見せる on the iPhone Duo opened like a book (direction.md "広い画面"): the code large
 * on the left page, to be held out to the friend; on the right page what to do and the way to
 * become the one who reads, at the foot of the page. Once read, the friends seal joining is the
 * left page, and what changes, the question after becoming friends and the buttons are the right
 * page. 戻る is the first button of the side band.
 */
export function QrShowSpread({
  vm,
  onBack,
  onScan,
  onShowAgain,
  onShare,
  animate = true,
  onCodePress,
}: QrShowScreenProps) {
  return (
    <Spread
      left={
        <SpreadPage centered>
          {vm.connected ? (
            <ConnectedMarks
              name={vm.connected.name}
              meet={
                vm.seal ? (
                  <SealJoin seal={vm.seal} size={112} animate={animate} />
                ) : null
              }
            />
          ) : (
            <SpreadCode vm={vm} animate={animate} onCodePress={onCodePress} />
          )}
        </SpreadPage>
      }
      right={
        <View style={{ flex: 1 }}>
          <NavBar onBack={onBack} />
          {vm.connected ? (
            <ConnectedAnswer
              vm={vm}
              onDone={onBack}
              onShowAgain={onShowAgain}
              onShare={onShare}
            />
          ) : (
            <SpreadPage
              foot={
                <SecondaryButton label="読み取る側になる" onPress={onScan} />
              }
            >
              <Text variant="title" accessibilityRole="header">
                {pageTitleText}
              </Text>
              <Text variant="body" color="inkSecondary">
                {howToRead}
              </Text>
              <Text variant="footnote" color="inkSecondary">
                {'QR コードは見せるたびに変わり、5 分で期限が切れます。'}
              </Text>
            </SpreadPage>
          )}
        </View>
      }
    />
  )
}

/**
 * A page of the QR spread: the words in a column under the navigation row (or in the middle of
 * the page), and what is pressed at its foot.
 * @returns Page.
 */
function SpreadPage({
  children,
  foot,
  centered,
}: {
  readonly children: ReactNode
  readonly foot?: ReactNode
  /** Set the column in the middle of the page (the code, the marks). */
  readonly centered?: boolean
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + navSpace + s(pageTopGap),
          paddingHorizontal: s('space5'),
          paddingBottom: s('space6'),
          gap: s('space4'),
          alignItems: centered ? 'center' : undefined,
          justifyContent: centered ? 'center' : undefined,
        }}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {foot ? (
        <View
          style={{
            paddingHorizontal: s('space5'),
            paddingTop: s('space3'),
            paddingBottom: bottomEdge(insets.bottom),
          }}
        >
          {foot}
        </View>
      ) : null}
    </View>
  )
}

/**
 * The code at the size of the left page of a spread.
 * @returns Code.
 */
function SpreadCode({
  vm,
  animate,
  onCodePress,
}: {
  readonly vm: QrShowVM
  readonly animate: boolean
  readonly onCodePress?: () => void
}) {
  const width = useContentWidth()
  return (
    <View style={{ alignItems: 'center' }}>
      <CodeCard
        vm={vm}
        card={Math.min(width, spreadCardMax)}
        animate={animate}
        onCodePress={onCodePress}
      />
    </View>
  )
}

/**
 * The time left on the code: a line in ink under the code that shrinks from both ends toward
 * the middle, smoothly, until the code is replaced. Only what is left is drawn (no track), so
 * it reads as running down, not as filling up.
 * @returns The line.
 */
function TimeLeft({
  width,
  remaining,
  total,
  animate,
}: {
  readonly width: number
  readonly remaining: number
  readonly total: number
  readonly animate: boolean
}) {
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const part = (sec: number) => Math.max(0, Math.min(1, sec / total))
  const left = useRef(new Animated.Value(part(remaining))).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs down each second
  useEffect(() => {
    left.setValue(part(remaining))
    if (!animate || reduceMotion) return
    // Over the coming second, run down to where the next second will be.
    const run = Animated.timing(left, {
      toValue: part(remaining - 1),
      duration: 1000,
      easing: Easing.linear,
      useNativeDriver: true,
    })
    run.start()
    return () => run.stop()
  }, [remaining, animate, reduceMotion])
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height: 2, marginTop: s('space4') }}
    >
      <Animated.View
        style={{
          width,
          height: 2,
          borderRadius: 1,
          backgroundColor: colors.ink,
          transform: [{ scaleX: left }],
        }}
      />
    </View>
  )
}

/**
 * Someone read the code: the two halves of the friends seal join, and what changes from now on.
 * When the default of sharing is still 自分だけ, it asks once whether the meals kept from now on
 * are shown to the new friend; the way on appears after the answer.
 * @returns The connected state.
 */
function Connected({
  vm,
  onDone,
  onShowAgain,
  onShare,
  meet,
}: {
  readonly vm: QrShowVM
  readonly onDone?: () => void
  readonly onShowAgain?: () => void
  readonly onShare?: (choice: ShareChoice) => void
  /** The two meeting: the halves of the friends seal joining. */
  readonly meet: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const friend = vm.connected
  if (!friend) return null
  const ask = vm.shareAsk
  const waiting = ask !== undefined && ask.answer === undefined
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: s('space6'),
      }}
    >
      {meet}
      <FadeIn
        index={3}
        style={{ alignSelf: 'stretch', alignItems: 'center', gap: s('space3') }}
      >
        <Text
          variant="title"
          align="center"
          accessibilityRole="header"
          style={{ marginTop: s('space6') }}
        >
          {`${friend.name}さんと友だちになりました`}
        </Text>
        <Text variant="body" color="inkSecondary" align="center">
          {connectedNote(friend.name, ask !== undefined)}
        </Text>
      </FadeIn>
      {ask ? (
        <FadeIn
          index={4}
          style={{
            alignSelf: 'stretch',
            marginTop: s('space8'),
            paddingTop: s('space6'),
            borderTopWidth: 1,
            borderTopColor: colors.rule,
          }}
        >
          <ShareAsk vm={ask} onAnswer={onShare} />
        </FadeIn>
      ) : null}
      {waiting ? null : (
        <FadeIn
          index={5}
          style={{ marginTop: s('space8'), alignSelf: 'stretch' }}
        >
          <ConnectedButtons onDone={onDone} onShowAgain={onShowAgain} />
        </FadeIn>
      )}
    </View>
  )
}

/**
 * What changes once someone read the code.
 * @param name - The new friend.
 * @param asking - The question about the meals kept from now on follows.
 * @returns The sentence.
 */
function connectedNote(name: string, asking: boolean): string {
  return asking
    ? `${name}さんがシェアした食事が、友だちのタブに届くようになります。`
    : `${name}さんがシェアした食事が、友だちのタブに届くようになります。あなたの食事は、「友だち」を選んだものだけが見えます。`
}

/**
 * The way on after someone read the code: 完了 goes back from the page, or show a fresh code for
 * the next person.
 * @returns Buttons.
 */
function ConnectedButtons({
  onDone,
  onShowAgain,
}: {
  readonly onDone?: () => void
  readonly onShowAgain?: () => void
}) {
  return (
    <ButtonStack secondary="続けて QR コードを表示" onSecondary={onShowAgain}>
      <PrimaryButton label="完了" onPress={onDone} />
    </ButtonStack>
  )
}

/**
 * The left page once the code was read, on a spread: the friends seal joining, large, and who.
 * @returns Marks and the heading.
 */
function ConnectedMarks({
  name,
  meet,
}: {
  readonly name: string
  /** The two meeting: the halves of the friends seal joining. */
  readonly meet: ReactNode
}) {
  const s = useSpace()
  return (
    <View style={{ alignItems: 'center', gap: s('space6') }}>
      {meet}
      <FadeIn index={3}>
        <Text variant="title" align="center" accessibilityRole="header">
          {`${name}さんと友だちになりました`}
        </Text>
      </FadeIn>
    </View>
  )
}

/**
 * The right page once the code was read, on a spread: what changes, the question about the meals
 * kept from now on (when sharing is still 自分だけ), and the buttons at the foot after the answer.
 * @returns Page.
 */
function ConnectedAnswer({
  vm,
  onDone,
  onShowAgain,
  onShare,
}: {
  readonly vm: QrShowVM
  readonly onDone?: () => void
  readonly onShowAgain?: () => void
  readonly onShare?: (choice: ShareChoice) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const friend = vm.connected
  if (!friend) return null
  const ask = vm.shareAsk
  const waiting = ask !== undefined && ask.answer === undefined
  return (
    <SpreadPage
      foot={
        waiting ? undefined : (
          <ConnectedButtons onDone={onDone} onShowAgain={onShowAgain} />
        )
      }
    >
      <FadeIn index={3}>
        <Text variant="body" color="inkSecondary">
          {connectedNote(friend.name, ask !== undefined)}
        </Text>
      </FadeIn>
      {ask ? (
        <FadeIn
          index={4}
          style={{
            marginTop: s('space4'),
            paddingTop: s('space6'),
            borderTopWidth: 1,
            borderTopColor: colors.rule,
          }}
        >
          <ShareAsk vm={ask} onAnswer={onShare} />
        </FadeIn>
      ) : null}
    </SpreadPage>
  )
}

/** Size of the friends seal as it joins, on a phone: the moment itself, its date and words legible. */
export const friendSealJoinSize = 96
