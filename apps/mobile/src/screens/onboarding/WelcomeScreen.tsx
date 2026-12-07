import { breakName, printGap, screenMargin, textStyles } from '@hinami/design'
import { useEffect, useRef } from 'react'
import { Animated, Easing, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Tagline, tagline, Wordmark } from '../../components/Logo'
import { FadeIn } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import {
  bottomEdge,
  gridColumns,
  Rule,
  useContentWidth,
} from '../../components/Screen'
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

/**
 * The title of ようこそ: the symbol drawing itself, then the name and the tagline.
 * @returns The title, read as one header.
 */
function WelcomeTitle({
  symbolSize,
  wordmarkHeight,
}: {
  readonly symbolSize: number
  readonly wordmarkHeight: number
}) {
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`ひなみ、${tagline}`}
      style={{ alignItems: 'center', gap: s('space4') }}
    >
      <DrawnSymbol size={symbolSize} />
      <FadeIn delay={beat.wordmark}>
        <Wordmark height={wordmarkHeight} />
      </FadeIn>
      <FadeIn delay={beat.name}>
        <Tagline spacing={3} />
      </FadeIn>
    </View>
  )
}

/**
 * The frontispiece of the first spread (iPhone Duo, open like a book): the title of ようこそ alone
 * in the middle of the left page, the plate and the chopsticks drawing themselves larger than on
 * an iPhone. The only frontispiece in the app (direction.md "広い画面"); the right page is
 * ようこそ without its title (WelcomeScreen titleBeside).
 */
export function WelcomeFrontispiece() {
  const { colors } = useTheme()
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <WelcomeTitle symbolSize={120} wordmarkHeight={34} />
    </View>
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
  /**
   * The title stands on the frontispiece beside this page (iPhone Duo, open like a book), so the
   * page starts with the album page and does not repeat the logo.
   */
  readonly titleBeside?: boolean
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
  titleBeside,
}: WelcomeScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const width = useContentWidth()
  const gap = s(printGap)
  const columns = gridColumns(3, width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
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
        {titleBeside ? null : (
          <WelcomeTitle symbolSize={84} wordmarkHeight={30} />
        )}
        <View
          style={{
            marginTop: titleBeside ? 0 : s('space10'),
            gap: s('space3'),
          }}
        >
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
                    <Text variant="caption" color="inkSecondary">
                      {lines(p.place, textStyles.caption.size)}
                    </Text>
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
          paddingBottom: bottomEdge(insets.bottom) + s('space3'),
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
