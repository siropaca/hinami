import { paletteFor, quietMotion } from '@hinami/design'
import { type ReactNode, useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import {
  GlassIconButton,
  PrimaryButton,
  TextLink,
} from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { HeadingGroup } from '../../components/Screen'
import { Text } from '../../components/Text'
import {
  ThemeProvider,
  useSpace,
  useTextScale,
  useTheme,
} from '../../theme/theme'
import { FriendMark } from './parts'
import { QrCode } from './QrCode'
import { MarksMeet } from './QrShowScreen'
import { ShareAsk } from './ShareAsk'
import type { QrScanVM, ShareChoice } from './types'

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
}: QrScanScreenProps) {
  const { colors, highContrast, reduceMotion } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const locked = vm.phase !== 'scanning'
  // Camera chrome stays compact like the OS camera; the card below follows the text size.
  const cap = Math.min(useTextScale(), 1.3)
  const guide = 248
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
  const centerY = Math.round(frame.height * 0.4)
  const light = paletteFor('light', highContrast)
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0A08' }}>
      {/* The camera stand-in: a dim room, and a friend's phone held up with its code. */}
      <Svg
        width={frame.width}
        height={frame.height}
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
        <Rect width={frame.width} height={frame.height} fill="url(#room)" />
      </Svg>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          left: (frame.width - 208) / 2,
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
          left: (frame.width - guide) / 2,
          top: centerY - guide / 2,
          width: guide,
          height: guide,
          transform: [{ scale: guideScale }],
        }}
      >
        <Corners color={locked ? colors.gold : colors.ink} />
      </Animated.View>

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
          bottom: Math.max(insets.bottom, 10),
        }}
      >
        {vm.phase === 'scanning' ? (
          <View style={{ alignItems: 'center', paddingBottom: s('space4') }}>
            <Glass interactive style={{ height: 48, borderRadius: 24 }}>
              <Pressable
                onPress={onShowMine}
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
                />
              </ScrollView>
            </Glass>
          </FadeIn>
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

/** What the card says at each step after a code is read. */
function PhaseCard({
  vm,
  onClose,
  onBefriend,
  onShare,
  onRetry,
}: {
  readonly vm: QrScanVM
  readonly onClose?: () => void
  readonly onBefriend?: () => void
  readonly onShare?: (choice: ShareChoice) => void
  readonly onRetry?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const f = vm.found
  if (vm.phase === 'expired' || !f) {
    return (
      <View style={{ gap: s('space3') }}>
        <HeadingGroup>
          <Text variant="heading">この QR コードは切れています</Text>
          <Text variant="footnote" color="inkSecondary">
            QR コードは見せるたびに変わり、5
            分で切れます。もう一度、見せてもらってください。
          </Text>
        </HeadingGroup>
        <View style={{ marginTop: s('space2') }}>
          <PrimaryButton label="もう一度読み取る" onPress={onRetry} />
        </View>
      </View>
    )
  }
  if (vm.phase === 'already') {
    return (
      <View style={{ gap: s('space3'), alignItems: 'center' }}>
        <FriendMark initial={f.initial} size={56} />
        <Text variant="heading" align="center">
          {`${f.name}さんとは、もう友だちです`}
        </Text>
        <View style={{ alignSelf: 'stretch', marginTop: s('space2') }}>
          <PrimaryButton label="閉じる" onPress={onClose} />
        </View>
      </View>
    )
  }
  if (vm.phase === 'done') {
    const ask = vm.shareAsk
    return (
      <View style={{ gap: s('space3'), alignItems: 'center' }}>
        <MarksMeet mine={vm.myInitial} theirs={f.initial} size={56} />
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
        {ask && !ask.answer ? null : (
          <View style={{ alignSelf: 'stretch', marginTop: s('space2') }}>
            <PrimaryButton label="閉じる" onPress={onClose} />
          </View>
        )}
      </View>
    )
  }
  return (
    <View style={{ gap: s('space3'), alignItems: 'center' }}>
      <FriendMark initial={f.initial} size={56} />
      <HeadingGroup>
        <Text variant="heading" align="center">
          {`${f.name}さんと友だちになりますか`}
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
      <View style={{ alignSelf: 'stretch', marginTop: s('space2') }}>
        <PrimaryButton label="友だちになる" onPress={onBefriend} />
      </View>
      <TextLink onPress={onClose}>やめる</TextLink>
    </View>
  )
}
