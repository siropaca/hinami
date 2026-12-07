import { paletteFor, quietMotion } from '@hinami/design'
import { type ReactNode, useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import {
  ButtonStack,
  GlassIconButton,
  PrimaryButton,
} from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { bottomEdge, HeadingGroup } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import {
  ThemeProvider,
  useSpace,
  useTextScale,
  useTheme,
} from '../../theme/theme'
import { QrCode } from './QrCode'
import { friendSealJoinSize, Meet } from './QrShowScreen'
import { ShareAsk } from './ShareAsk'
import type { FriendSealVM, QrScanVM, ShareChoice } from './types'

/** Props of QrScanScreen. */
export interface QrScanScreenProps {
  readonly vm: QrScanVM
  readonly onClose?: () => void
  /** 友だちになる. */
  readonly onBefriend?: () => void
  /** The answer to the question after becoming friends. */
  readonly onShare?: (choice: ShareChoice) => void
  readonly onRetry?: () => void
  readonly onShowMine?: () => void
  /**
   * 割印 (a design option to compare): once friends, the two halves of the friends seal join
   * where the two marks meet as it is.
   */
  readonly seal?: FriendSealVM
  /** Play the seal joining (off in the gallery's still frames). */
  readonly animate?: boolean
}

/**
 * QR コードを読み取る: the camera, always dark like the OS camera. Reading a code asks once
 * (「はるかさんと友だちになりますか」) and 友だちになる makes the friendship on the spot. Right
 * after, it asks once whether the meals kept from now on are shown to the new friend.
 *
 * Mock: the viewfinder is a stand-in (a friend's phone held up, showing a code). Production uses
 * expo-camera's barcode scanning (CameraView with barcodeScannerSettings: qr); a code read by the
 * OS camera without the app installed opens the App Store page instead.
 */
export function QrScanScreen(props: QrScanScreenProps) {
  const theme = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={theme.highContrast}
      textScale={theme.textScale}
      reduceMotion={theme.reduceMotion}
    >
      <ScanBody {...props} />
    </ThemeProvider>
  )
}

/** Size of the guide's square. */
const guide = 248

/**
 * The camera stand-in: a dim room, a friend's phone held up with its code, and the guide's four
 * corners, gold and closing in once the code is read. Fills the view it is in.
 * @returns Camera view.
 */
function ScanView({
  vm,
  width,
  height,
}: {
  readonly vm: QrScanVM
  readonly width: number
  readonly height: number
}) {
  const { colors, highContrast, reduceMotion } = useTheme()
  const locked = vm.phase !== 'scanning'
  const lock = useRef(new Animated.Value(locked ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(lock, {
      toValue: locked ? 1 : 0,
      duration: reduceMotion ? 0 : quietMotion.enterMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [locked, lock, reduceMotion])
  const guideScale = lock.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.86],
  })
  const centerY = Math.round(height * 0.4)
  const light = paletteFor('light', highContrast)
  return (
    <>
      {/* The camera stand-in: a dim room, and a friend's phone held up with its code. */}
      <Svg
        width={width}
        height={height}
        style={{ position: 'absolute' }}
        aria-hidden
      >
        <Defs>
          <RadialGradient id="room" cx="50%" cy="42%" r="70%">
            <Stop offset="0" stopColor="#3A3128" stopOpacity="1" />
            <Stop offset="0.55" stopColor="#1A1612" stopOpacity="1" />
            <Stop offset="1" stopColor="#080706" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#room)" />
      </Svg>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          left: (width - 208) / 2,
          top: centerY - 150,
          width: 208,
          height: 300,
          borderRadius: 34,
          backgroundColor: '#1E1A16',
          padding: 8,
          transform: [{ rotate: '-4deg' }],
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: 27,
            backgroundColor: light.paper,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.92,
          }}
        >
          <QrCode seed={vm.seed} size={168} animate={false} />
        </View>
      </View>

      {/* The guide: four corners, gold once the code is read. */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: (width - guide) / 2,
          top: centerY - guide / 2,
          width: guide,
          height: guide,
          transform: [{ scale: guideScale }],
        }}
      >
        <Corners color={locked ? colors.gold : colors.ink} />
      </Animated.View>
    </>
  )
}

/**
 * The way to show one's own code instead, on glass under the camera.
 * @returns Button.
 */
function ShowMineButton({ onPress }: { readonly onPress?: () => void }) {
  return (
    <Glass interactive style={{ height: 48, borderRadius: 24 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 20,
        }}
      >
        <Icon name="qr" size={19} color="ink" />
        <Text variant="subhead" style={{ fontWeight: '500' }}>
          自分の QR コードを見せる
        </Text>
      </Pressable>
    </Glass>
  )
}

/**
 * The dark camera page and the card that rises when a code is read.
 * @returns The scan page.
 */
function ScanBody({
  vm,
  onClose,
  onBefriend,
  onShare,
  onRetry,
  onShowMine,
  seal,
  animate,
}: QrScanScreenProps) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const locked = vm.phase !== 'scanning'
  // Camera chrome stays compact like the OS camera; the card below follows the text size.
  const cap = Math.min(useTextScale(), 1.3)
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0A08' }}>
      <ScanView vm={vm} width={frame.width} height={frame.height} />

      {/* Top: what to do, and close on the right. */}
      <View
        style={{
          position: 'absolute',
          top: insets.top,
          left: 0,
          right: 0,
          paddingHorizontal: 16,
          height: 52,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      </View>
      <View
        style={{
          position: 'absolute',
          top: insets.top + 60,
          left: s('space5'),
          right: s('space5'),
          alignItems: 'center',
          gap: s('space1'),
        }}
      >
        <Text
          variant="heading"
          align="center"
          accessibilityRole="header"
          style={{ fontSize: 18 * cap, lineHeight: 27 * cap }}
        >
          QR コードを読み取る
        </Text>
        <Text
          variant="footnote"
          color="inkSecondary"
          align="center"
          style={{ fontSize: 13 * cap, lineHeight: 20 * cap }}
        >
          {locked
            ? '読み取りました'
            : '友だちの QR コードを、枠に合わせてください'}
        </Text>
      </View>

      {/* Bottom: the card, or the way to show one's own code. */}
      <View
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: bottomEdge(insets.bottom),
        }}
      >
        {vm.phase === 'scanning' ? (
          <View style={{ alignItems: 'center', paddingBottom: s('space4') }}>
            <ShowMineButton onPress={onShowMine} />
          </View>
        ) : (
          <FadeIn key={vm.phase}>
            <Glass style={{ borderRadius: 32 }}>
              <ScrollView
                style={{
                  maxHeight: frame.height - insets.top - insets.bottom - 72,
                }}
                contentContainerStyle={{ padding: s('space5') }}
                showsVerticalScrollIndicator={false}
              >
                <PhaseCard
                  vm={vm}
                  onClose={onClose}
                  onBefriend={onBefriend}
                  onShare={onShare}
                  onRetry={onRetry}
                  seal={seal}
                  animate={animate}
                />
              </ScrollView>
            </Glass>
          </FadeIn>
        )}
      </View>
    </View>
  )
}

/**
 * QR コードを読み取る on the iPhone Duo opened like a book (direction.md "広い画面", 全面を覆う画面):
 * the camera on the left page, and on the right page what was read, where the right thumb
 * reaches: the friend and the question, or what happened, with the buttons at the foot of the
 * page. While aiming, the right page says what to do and keeps the way to show one's own code at
 * its foot. × stays at the top right, as on an iPhone. Nothing lies on the fold. Always dark.
 */
export function QrScanSpread(props: QrScanScreenProps) {
  const theme = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={theme.highContrast}
      textScale={theme.textScale}
      reduceMotion={theme.reduceMotion}
    >
      <Spread
        left={<ScanViewPage vm={props.vm} />}
        right={<ScanAnswerPage {...props} />}
      />
    </ThemeProvider>
  )
}

/**
 * The left page of the scan on a spread: the camera across the whole page.
 * @returns Page.
 */
function ScanViewPage({ vm }: { readonly vm: QrScanVM }) {
  const frame = useSafeAreaFrame()
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0A08' }}>
      <ScanView vm={vm} width={frame.width} height={frame.height} />
    </View>
  )
}

/**
 * The right page of the scan on a spread: × at the top right, the title and what to do, then what
 * was read in the middle of the page, and the buttons at its foot.
 * @returns Page.
 */
function ScanAnswerPage({
  vm,
  onClose,
  onBefriend,
  onShare,
  onRetry,
  onShowMine,
  seal,
  animate,
}: QrScanScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const locked = vm.phase !== 'scanning'
  const handlers = { onClose, onBefriend, onShare, onRetry, seal, animate }
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={onClose} />
      <View style={{ height: insets.top + navBarHeight }} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: s('space5'),
          paddingBottom: s('space6'),
          gap: s('space8'),
        }}
        showsVerticalScrollIndicator={false}
      >
        <HeadingGroup>
          <Text variant="title" accessibilityRole="header">
            QR コードを読み取る
          </Text>
          <Text variant="body" color="inkSecondary">
            {locked
              ? '読み取りました。'
              : '友だちの QR コードを、枠に合わせてください。会っている友だちに、HINAMI で見せてもらいます。'}
          </Text>
        </HeadingGroup>
        {locked ? (
          <FadeIn
            key={vm.phase}
            style={{
              flexGrow: 1,
              justifyContent: 'center',
              gap: s('space3'),
              alignItems: centered(vm) ? 'center' : undefined,
            }}
          >
            <PhaseWords vm={vm} {...handlers} />
          </FadeIn>
        ) : null}
      </ScrollView>
      <View
        style={{
          paddingHorizontal: s('space5'),
          paddingTop: s('space3'),
          paddingBottom: bottomEdge(insets.bottom),
          alignItems: locked ? undefined : 'center',
        }}
      >
        {locked ? (
          <PhaseActions vm={vm} {...handlers} />
        ) : (
          <ShowMineButton onPress={onShowMine} />
        )}
      </View>
    </View>
  )
}

/** The four corners of the guide. */
function Corners({ color }: { readonly color: string }) {
  const arm = 34
  const w = 3
  const corner = (pos: object, edges: object): ReactNode => (
    <View
      style={{
        position: 'absolute',
        width: arm,
        height: arm,
        borderColor: color,
        ...pos,
        ...edges,
      }}
    />
  )
  return (
    <>
      {corner(
        { top: 0, left: 0 },
        { borderTopWidth: w, borderLeftWidth: w, borderTopLeftRadius: 14 },
      )}
      {corner(
        { top: 0, right: 0 },
        { borderTopWidth: w, borderRightWidth: w, borderTopRightRadius: 14 },
      )}
      {corner(
        { bottom: 0, left: 0 },
        {
          borderBottomWidth: w,
          borderLeftWidth: w,
          borderBottomLeftRadius: 14,
        },
      )}
      {corner(
        { bottom: 0, right: 0 },
        {
          borderBottomWidth: w,
          borderRightWidth: w,
          borderBottomRightRadius: 14,
        },
      )}
    </>
  )
}

/** Handlers of the steps after a code is read, and how becoming friends is drawn. */
interface PhaseHandlers {
  readonly onClose?: () => void
  readonly onBefriend?: () => void
  readonly onShare?: (choice: ShareChoice) => void
  readonly onRetry?: () => void
  /** 割印: the seal joins in place of the two marks. */
  readonly seal?: FriendSealVM
  readonly animate?: boolean
}

/**
 * Whether the step's words sit in the middle (the friend's mark above them) or at the start
 * (the code is no longer valid).
 * @param vm - The scan.
 * @returns True to center.
 */
function centered(vm: QrScanVM): boolean {
  return !(vm.phase === 'expired' || !vm.found)
}

/** What the card says at each step after a code is read: the words, then the buttons. */
function PhaseCard({
  vm,
  ...handlers
}: { readonly vm: QrScanVM } & PhaseHandlers) {
  const s = useSpace()
  return (
    <View
      style={{
        gap: s('space3'),
        alignItems: centered(vm) ? 'center' : undefined,
      }}
    >
      <PhaseWords vm={vm} {...handlers} />
      <PhaseActions vm={vm} {...handlers} />
    </View>
  )
}

/**
 * The words of each step after a code is read (who, and what becoming friends means), laid in
 * the parent's column.
 * @returns Parts of the step.
 */
function PhaseWords({
  vm,
  onShare,
  seal,
  animate,
}: { readonly vm: QrScanVM } & PhaseHandlers) {
  const { colors } = useTheme()
  const s = useSpace()
  const f = vm.found
  if (vm.phase === 'expired' || !f) {
    return (
      <HeadingGroup>
        <Text variant="heading">この QR コードは切れています</Text>
        <Text variant="footnote" color="inkSecondary">
          QR コードは見せるたびに変わり、5
          分で切れます。もう一度、見せてもらってください。
        </Text>
      </HeadingGroup>
    )
  }
  if (vm.phase === 'already') {
    return (
      <>
        <PersonMark size={56} />
        <Text variant="heading" align="center">
          {`${f.name}さんとは、もう友だちです`}
        </Text>
      </>
    )
  }
  if (vm.phase === 'done') {
    const ask = vm.shareAsk
    return (
      <>
        {/* The seal is the moment itself: larger than the marks, its date (the day the two
            met) and words legible. */}
        <Meet
          seal={seal}
          size={seal ? friendSealJoinSize : 56}
          animate={animate}
        />
        <Text
          variant="heading"
          align="center"
          accessibilityRole="header"
          style={{ marginTop: s('space2') }}
        >
          {`${f.name}さんと友だちになりました`}
        </Text>
        {ask ? (
          <View
            style={{
              alignSelf: 'stretch',
              marginTop: s('space2'),
              paddingTop: s('space4'),
              borderTopWidth: 1,
              borderTopColor: colors.rule,
            }}
          >
            <ShareAsk vm={ask} onAnswer={onShare} variant="name" />
          </View>
        ) : (
          <Text variant="footnote" color="inkSecondary" align="center">
            {vm.firstFriend
              ? `これから残す食事は、食事ごとに「友だち」を選ぶと、${f.name}さんに見えます。これまでの記録は、自分だけのままです。`
              : `${f.name}さんがシェアした食事が、友だちのタブに届くようになります。`}
          </Text>
        )}
      </>
    )
  }
  return (
    <>
      <PersonMark size={56} />
      <HeadingGroup>
        <Text variant="heading" align="center">
          {`${f.name}さんと友だちになりますか？`}
        </Text>
        <Text
          variant="footnote"
          color="inkSecondary"
          align="center"
          style={{ alignSelf: 'stretch' }}
        >
          友だちになると、お互いがシェアした食事が見えるようになります。
        </Text>
      </HeadingGroup>
    </>
  )
}

/**
 * The buttons of each step after a code is read. While the question after becoming friends waits
 * for its answer, there is none (閉じる comes after the answer).
 * @returns Buttons, or nothing.
 */
function PhaseActions({
  vm,
  onClose,
  onBefriend,
  onRetry,
}: { readonly vm: QrScanVM } & PhaseHandlers) {
  const s = useSpace()
  const f = vm.found
  const stretch = { alignSelf: 'stretch', marginTop: s('space2') } as const
  if (vm.phase === 'expired' || !f) {
    return (
      <View style={{ marginTop: s('space2') }}>
        <PrimaryButton label="もう一度読み取る" onPress={onRetry} />
      </View>
    )
  }
  if (vm.phase === 'already') {
    return (
      <View style={stretch}>
        <PrimaryButton label="閉じる" onPress={onClose} />
      </View>
    )
  }
  if (vm.phase === 'done') {
    const ask = vm.shareAsk
    return ask && !ask.answer ? null : (
      <View style={stretch}>
        <PrimaryButton label="閉じる" onPress={onClose} />
      </View>
    )
  }
  return (
    <View style={stretch}>
      <ButtonStack secondary="やめる" onSecondary={onClose}>
        <PrimaryButton label="友だちになる" onPress={onBefriend} />
      </ButtonStack>
    </View>
  )
}
