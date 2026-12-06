import { breakName, printGap, screenMargin, textStyles } from '@hinami/design'
import { useEffect, useRef } from 'react'
import { Animated, Easing, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Tagline, tagline, Wordmark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { PlaceName } from '../../components/PlaceName'
import { Rule, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { OsAlert } from '../settings/parts'
import { DrawnSymbol, symbolDrawMs } from './DrawnSymbol'
import { GoogleButton } from './GoogleButton'
import type { WelcomeVM } from './types'

/** When each part of ようこそ appears, in ms from opening (after the symbol has drawn itself). */
const beat = {
  wordmark: symbolDrawMs - 500,
  name: symbolDrawMs - 380,
  rule: symbolDrawMs - 260,
  page: symbolDrawMs - 120,
  lines: symbolDrawMs + 160,
  action: symbolDrawMs + 420,
} as const

/**
 * A rule drawn from left to right, like the first line ruled on a new album page.
 */
export function DrawnRule({ delay }: { readonly delay: number }) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current
  useEffect(() => {
    if (reduceMotion) return
    Animated.timing(v, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [delay, reduceMotion, v])
  return (
    <Animated.View
      style={{ transform: [{ scaleX: v }], transformOrigin: 'left' }}
    >
      <Rule strong />
    </Animated.View>
  )
}

/** Props of WelcomeScreen. */
export interface WelcomeScreenProps {
  readonly vm: WelcomeVM
  /** Sign in with Google (the OS asks first, then the web sheet). */
  readonly onGoogle?: () => void
  readonly onTerms?: () => void
  readonly onPrivacy?: () => void
  /** The OS asks before opening the Google sign-in sheet (the mock draws a stand-in). */
  readonly signingIn?: boolean
  readonly onSignInAnswer?: (go: boolean) => void
}

/**
 * ようこそ: one quiet page. The symbol draws itself (the plate, then the chopsticks laid
 * across), the name appears, and the first page of an album is ruled and filled with a
 * morning, a noon and a night. Three lines say what HINAMI does. 「Google で続ける」 (PHASE 1
 * signs in with Google only; Sign in with Apple comes before the App Store) makes the account in
 * one tap. Right under it, continuing is said to agree to the terms, and photos are said to be
 * sent to the AI (App Store 5.1.2(i): told before anything is sent; it can be stopped in 設定).
 * They stay pinned at the bottom while the page above scrolls (so they are never pushed off the
 * screen at the largest text sizes).
 */
export function WelcomeScreen({
  vm,
  onGoogle,
  onTerms,
  onPrivacy,
  signingIn,
  onSignInAnswer,
}: WelcomeScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const width = useContentWidth()
  const gap = s(printGap)
  const size = Math.floor((width - gap * 2) / 3)
  const scale = useTextScale()
  /** Breaks a short name under a print at natural points (spaces, 「・」), never mid-word. */
  const lines = (text: string, fontSize: number) =>
    (breakName(text, size / (fontSize * scale)) ?? [text]).join('\n')
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + s('space8'),
          paddingBottom: s('space6'),
          paddingHorizontal: screenMargin,
        }}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={`ひなみ、${tagline}`}
          style={{ alignItems: 'center', gap: s('space4') }}
        >
          <DrawnSymbol size={84} />
          <FadeIn delay={beat.wordmark}>
            <Wordmark height={30} />
          </FadeIn>
          <FadeIn delay={beat.name}>
            <Tagline spacing={3} />
          </FadeIn>
        </View>
        <View style={{ marginTop: s('space10'), gap: s('space3') }}>
          <DrawnRule delay={beat.rule} />
          <FadeIn delay={beat.page}>
            <View style={{ gap: 2, paddingTop: s('space2') }}>
              <Text variant="name">{vm.page.heading}</Text>
              <Text variant="caption" color="inkSecondary">
                {vm.page.note}
              </Text>
            </View>
          </FadeIn>
          <View style={{ flexDirection: 'row', gap }}>
            {vm.page.prints.map((p, i) => (
              <FadeIn key={p.photo.id} index={i} delay={beat.page + 80}>
                <View
                  accessible
                  accessibilityLabel={p.a11yLabel}
                  style={{ width: size, gap: s('space1') }}
                >
                  <Thumb photo={p.photo} size={size} />
                  <Text variant="caption" color="inkSecondary">
                    {p.time}
                  </Text>
                  <View>
                    <Text variant="nameSmall">
                      {lines(p.name, textStyles.nameSmall.size)}
                    </Text>
                    <PlaceName
                      name={p.place}
                      variant="caption"
                      color="inkSecondary"
                      width={size}
                    />
                  </View>
                </View>
              </FadeIn>
            ))}
          </View>
        </View>
        <View style={{ marginTop: s('space8') }}>
          {vm.lines.map((line, i) => (
            <FadeIn key={line} index={i} delay={beat.lines}>
              {i > 0 ? <Rule /> : null}
              <Text variant="name" style={{ paddingVertical: s('space3') }}>
                {line}
              </Text>
            </FadeIn>
          ))}
        </View>
      </ScrollView>
      <FadeIn
        delay={beat.action}
        style={{
          gap: s('space3'),
          paddingHorizontal: screenMargin,
          paddingTop: s('space3'),
          paddingBottom: insets.bottom + s('space3'),
          backgroundColor: colors.paper,
          boxShadow: `0 -16px 16px ${colors.paper}`,
        }}
      >
        <GoogleButton onPress={onGoogle} />
        <Text variant="caption" color="inkSecondary" align="center">
          {'続けると、'}
          <Text
            variant="caption"
            color="gold"
            accessibilityRole="link"
            onPress={onTerms}
            style={{ fontWeight: '600' }}
          >
            利用規約
          </Text>
          {'と'}
          <Text
            variant="caption"
            color="gold"
            accessibilityRole="link"
            onPress={onPrivacy}
            style={{ fontWeight: '600' }}
          >
            プライバシーポリシー
          </Text>
          {
            'に同意したことになります。写真は AI に送って、種類と名前を読み取ります。設定で止められます。'
          }
        </Text>
      </FadeIn>
      {signingIn ? (
        <OsAlert
          title="“HINAMI”がサインインのために“google.com”を使用しようとしています"
          message="これにより、App と Web サイトがあなたに関する情報を共有することを許可します。"
          actions={[
            { label: 'キャンセル', onPress: () => onSignInAnswer?.(false) },
            {
              label: '続ける',
              preferred: true,
              onPress: () => onSignInAnswer?.(true),
            },
          ]}
        />
      ) : null}
    </View>
  )
}
