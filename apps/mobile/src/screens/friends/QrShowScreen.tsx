import { paletteFor, quietMotion, radius } from '@hinami/design'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  PrimaryButton,
  SecondaryButton,
  TextLink,
} from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { QrCode } from './QrCode'
import { ShareAsk } from './ShareAsk'
import type { QrShowVM, ShareChoice } from './types'

/** Props of QrShowScreen. */
export interface QrShowScreenProps {
  readonly vm: QrShowVM
  readonly onClose?: () => void
  readonly onScan?: () => void
  /** After someone connected: show a fresh code for the next person. */
  readonly onShowAgain?: () => void
  /** The answer to the question after becoming friends. */
  readonly onShare?: (choice: ShareChoice) => void
  /** Draw the code band by band (off in the gallery's still frames). */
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
 * QR コードを見せる: the code to be read in person. Showing it is the request; the friend who
 * reads it and presses 友だちになる accepts. The code changes every time and expires in a few
 * minutes, so a screenshot that travels cannot bring strangers in.
 */
export function QrShowScreen({
  vm,
  onClose,
  onScan,
  onShowAgain,
  onShare,
  animate = true,
  onCodePress,
}: QrShowScreenProps) {
  const { colors, highContrast } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const card = Math.min(width, 300)
  const light = paletteFor('light', highContrast)
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        topSpace={navBarHeight + s('space4')}
        contentStyle={vm.connected ? { flexGrow: 1 } : undefined}
      >
        {vm.connected ? (
          <Connected
            vm={vm}
            onClose={onClose}
            onShowAgain={onShowAgain}
            onShare={onShare}
          />
        ) : (
          <View style={{ alignItems: 'center' }}>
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
                accessibilityRole="header"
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
            <Text
              variant="body"
              color="inkSecondary"
              align="center"
              style={{ marginTop: s('space6') }}
            >
              会っている友だちに、HINAMI
              で読み取ってもらってください。読み取った人が「友だちになる」を押すと、その場で友だちになります。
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
 * Someone read the code: the two marks are set side by side, and what changes from now on.
 * When the default of sharing is still 自分だけ, it asks once whether the meals kept from now on
 * are shown to the new friend; the way on appears after the answer.
 * @returns The connected state.
 */
function Connected({
  vm,
  onClose,
  onShowAgain,
  onShare,
}: {
  readonly vm: QrShowVM
  readonly onClose?: () => void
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
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: navBarHeight,
      }}
    >
      <MarksMeet />
      <FadeIn index={2}>
        <Text
          variant="caption"
          color="inkSecondary"
          align="center"
          style={{ marginTop: s('space3') }}
        >
          今日から友だち
        </Text>
      </FadeIn>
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
          {ask
            ? `${friend.name}さんがシェアした食事が、友だちのタブに届くようになります。`
            : `${friend.name}さんがシェアした食事が、友だちのタブに届くようになります。あなたの食事は、「友だち」を選んだものだけが見えます。`}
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
          style={{
            marginTop: s('space8'),
            alignSelf: 'stretch',
            gap: s('space4'),
            alignItems: 'center',
          }}
        >
          <View style={{ alignSelf: 'stretch' }}>
            <PrimaryButton label="閉じる" onPress={onClose} />
          </View>
          <TextLink onPress={onShowAgain}>ほかの人にも見せる</TextLink>
        </FadeIn>
      )}
    </View>
  )
}

/**
 * Two marks, the user's and the new friend's, slide in from apart and come to rest overlapping
 * a little, like two prints set side by side on a page (quiet motion).
 * @returns The pair of marks.
 */
export function MarksMeet({ size = 72 }: { readonly size?: number }) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: reduceMotion ? 200 : quietMotion.enterMs + 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [v, reduceMotion])
  const apart = reduceMotion ? 0 : size * 0.35
  const left = v.interpolate({ inputRange: [0, 1], outputRange: [-apart, 0] })
  const right = v.interpolate({ inputRange: [0, 1], outputRange: [apart, 0] })
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row' }}
    >
      <Animated.View style={{ opacity: v, transform: [{ translateX: left }] }}>
        <PersonMark size={size} />
      </Animated.View>
      <Animated.View
        style={{
          marginLeft: -size * 0.18,
          opacity: v,
          transform: [{ translateX: right }],
        }}
      >
        <PersonMark size={size} ring />
      </Animated.View>
    </View>
  )
}
