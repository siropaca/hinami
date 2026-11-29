import { Image } from 'expo-image'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassIconButton, TextLink } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { FadeIn, PressableScale, useAnimatedTo } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { photoUri } from '../../components/Photo'
import { useScreenWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import {
  ThemeProvider,
  useSpace,
  useTextScale,
  useTheme,
} from '../../theme/theme'
import { qty } from './format'
import { MealHitRow, NameRow } from './SearchScreen'
import type { LabelSearchVM, PhotoRect } from './types'

/*
 * ラベルで探す: photograph a label or a bag and see at once whether it was had before.
 * The camera is always dark (direction.md "明暗"). Production: expo-camera for the viewfinder
 * and Apple Vision text recognition on the device (VNRecognizeTextRequest, wrapped with the
 * Expo Modules API). Vertical labels and brush lettering may need the outside AI, with consent
 * (docs/ux/history.md "名前の候補"). The photo is never kept.
 */

/** The frame while aiming, before the label is found (0..1 of the photo). */
const aimRect: PhotoRect = { x: 0.12, y: 0.16, w: 0.76, h: 0.62 }

/** Length of each corner of the frame. */
const cornerSize = 26
const cornerStroke = 3

/** The four corners of the finder frame, drawn as open brackets. */
function Corners({
  color,
}: {
  readonly color: Animated.AnimatedInterpolation<string> | string
}) {
  const base = {
    position: 'absolute' as const,
    width: cornerSize,
    height: cornerSize,
    borderColor: color,
  }
  return (
    <>
      <Animated.View
        style={[
          base,
          {
            left: 0,
            top: 0,
            borderLeftWidth: cornerStroke,
            borderTopWidth: cornerStroke,
            borderTopLeftRadius: 8,
          },
        ]}
      />
      <Animated.View
        style={[
          base,
          {
            right: 0,
            top: 0,
            borderRightWidth: cornerStroke,
            borderTopWidth: cornerStroke,
            borderTopRightRadius: 8,
          },
        ]}
      />
      <Animated.View
        style={[
          base,
          {
            left: 0,
            bottom: 0,
            borderLeftWidth: cornerStroke,
            borderBottomWidth: cornerStroke,
            borderBottomLeftRadius: 8,
          },
        ]}
      />
      <Animated.View
        style={[
          base,
          {
            right: 0,
            bottom: 0,
            borderRightWidth: cornerStroke,
            borderBottomWidth: cornerStroke,
            borderBottomRightRadius: 8,
          },
        ]}
      />
    </>
  )
}

/**
 * A soft line that sweeps down the label while the words are read (none with Reduce Motion).
 * @returns The sweep.
 */
function ReadingSweep({ height }: { readonly height: number }) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) return
    const loop = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration: 900,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    )
    loop.start()
    return () => loop.stop()
  }, [v, reduceMotion])
  if (reduceMotion) return null
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 8,
        right: 8,
        top: 0,
        height: 2,
        borderRadius: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [6, Math.max(6, height - 8)],
            }),
          },
        ],
      }}
    />
  )
}

/** Props of the viewfinder. */
interface FinderProps {
  readonly vm: LabelSearchVM
  readonly width: number
  readonly compactHeight: number
}

/**
 * The viewfinder: the photo in 3:4, and the frame that closes in on the label once it is found.
 * After the shutter the window narrows and the results come up below; the photo keeps its scale.
 */
function Finder({ vm, width, compactHeight }: FinderProps) {
  const { colors } = useTheme()
  const photoH = Math.round((width * 4) / 3)
  const result =
    vm.phase === 'found' || vm.phase === 'none' || vm.phase === 'unreadable'
  const p = useAnimatedTo(vm.phase === 'aim' ? 0 : 1, 360)
  const r = vm.label
  // Narrowing keeps the label in the window: the crop centers on it, within the photo.
  const labelMid = (r.y + r.h / 2) * photoH
  const compactTop = Math.min(
    0,
    Math.max(compactHeight - photoH, compactHeight / 2 - labelMid),
  )
  const c = useAnimatedTo(result ? 1 : 0, 320)
  const h = c.interpolate({
    inputRange: [0, 1],
    outputRange: [photoH, compactHeight],
  })
  const imageTop = c.interpolate({
    inputRange: [0, 1],
    outputRange: [0, compactTop],
  })
  const lerp = (a: number, b: number) =>
    p.interpolate({ inputRange: [0, 1], outputRange: [a, b] })
  const left = lerp(aimRect.x * width, r.x * width)
  const frameW = lerp(aimRect.w * width, r.w * width)
  const top = Animated.add(imageTop, lerp(aimRect.y * photoH, r.y * photoH))
  const frameH = lerp(aimRect.h * photoH, r.h * photoH)
  const color = p.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(255, 255, 255, 0.85)', colors.gold],
  })
  const pill: Partial<Record<LabelSearchVM['phase'], string>> = {
    aim: 'ラベルや袋の文字を、枠に入れてください',
    locked: 'ラベルを見つけました',
    reading: '文字を読んでいます',
  }
  return (
    <Animated.View
      style={{
        width,
        height: h,
        overflow: 'hidden',
        backgroundColor: '#000',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: imageTop,
          width,
          height: photoH,
        }}
      >
        <Image
          source={photoUri(vm.photo, width, photoH)}
          style={{ width, height: photoH }}
          contentFit="cover"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left,
          top,
          width: frameW,
          height: frameH,
        }}
      >
        <Corners color={color} />
        {vm.phase === 'reading' ? <ReadingSweep height={r.h * photoH} /> : null}
      </Animated.View>
      {pill[vm.phase] ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 14,
            alignItems: 'center',
          }}
        >
          <FadeIn key={vm.phase}>
            <Glass
              style={{
                borderRadius: 18,
                paddingHorizontal: 16,
                paddingVertical: 8,
              }}
            >
              <Text
                variant="footnote"
                maxScale={1.4}
                accessibilityLiveRegion="polite"
                style={{ fontWeight: '500' }}
              >
                {pill[vm.phase]}
              </Text>
            </Glass>
          </FadeIn>
        </View>
      ) : null}
    </Animated.View>
  )
}

/** The shutter (white, as in the OS camera). */
function Shutter({
  onPress,
  disabled,
}: {
  readonly onPress?: () => void
  readonly disabled?: boolean
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="撮って探す"
      accessibilityState={{ disabled }}
      scaleTo={0.92}
      style={{
        width: 78,
        height: 78,
        borderRadius: 39,
        borderWidth: 4,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <View
        style={{
          width: 62,
          height: 62,
          borderRadius: 31,
          backgroundColor: '#FFFFFF',
        }}
      />
    </PressableScale>
  )
}

/** Handlers of ラベルで探す. */
export interface LabelSearchHandlers {
  readonly onClose?: () => void
  readonly onShutter?: () => void
  readonly onLibrary?: () => void
  readonly onWord?: (word: string) => void
  readonly onItem?: (itemId: string) => void
  readonly onMeal?: (mealId: string) => void
  /** Open 検索 with these words (the word read, or empty to type). */
  readonly onSearch?: (q: string) => void
  readonly onRetake?: () => void
}

/** The controls under the viewfinder before the result: 写真から, the shutter, and the promise. */
function AimControls({
  vm,
  onShutter,
  onLibrary,
}: { readonly vm: LabelSearchVM } & LabelSearchHandlers) {
  const s = useSpace()
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: s('space4') }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 32,
        }}
      >
        <View style={{ width: 64, alignItems: 'center', gap: 4 }}>
          <GlassIconButton
            icon="photos"
            label="写真から選んで探す"
            onPress={onLibrary}
            size={48}
          />
          <Text variant="caption2" maxScale={1.4}>
            写真から
          </Text>
        </View>
        <Shutter onPress={onShutter} disabled={vm.phase === 'reading'} />
        <View style={{ width: 64 }} />
      </View>
      <Text variant="caption" color="inkSecondary" align="center">
        撮った写真は、記録に残りません
      </Text>
    </View>
  )
}

/** The words read from the label; the chosen one is the one the records are looked up by. */
function WordChips({
  words,
  selected,
  onWord,
}: {
  readonly words: readonly string[]
  readonly selected?: string
  readonly onWord?: (w: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ gap: s('space2') }}>
      <Text variant="caption" color="inkSecondary">
        読めた文字
      </Text>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space2') }}
      >
        {words.map((w) => {
          const on = w === selected
          return (
            <Pressable
              key={w}
              onPress={() => onWord?.(w)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${w}で探す`}
              style={({ pressed }) => ({
                minHeight: 36,
                paddingHorizontal: s('space4'),
                paddingVertical: 6,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: on ? colors.gold : colors.rule,
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text variant="name" color={on ? 'gold' : 'ink'}>
                {w}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** The answer under the narrowed viewfinder: found records, none yet, or not readable. */
function LabelResult({
  vm,
  onWord,
  onItem,
  onMeal,
  onSearch,
  onRetake,
}: { readonly vm: LabelSearchVM } & LabelSearchHandlers) {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const word = vm.selected ?? ''
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: s('space5'),
        paddingBottom: insets.bottom + 24,
        gap: s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      {vm.phase !== 'unreadable' ? (
        <FadeIn>
          <WordChips words={vm.words} selected={vm.selected} onWord={onWord} />
        </FadeIn>
      ) : null}
      {vm.phase === 'found' ? (
        <FadeIn index={1} style={{ gap: s('space4') }}>
          <Text variant="heading" accessibilityRole="header">
            {`前にも ${qty(vm.count, '回')}、残しています`}
          </Text>
          {vm.names.map((n, i) => (
            <FadeIn key={n.key} index={i + 2}>
              <NameRow hit={n} onPress={onItem} />
            </FadeIn>
          ))}
          {vm.meals.map((m, i) => (
            <FadeIn key={m.mealId} index={i + 2}>
              <MealHitRow meal={m} onPress={onMeal} size={56} />
            </FadeIn>
          ))}
        </FadeIn>
      ) : null}
      {vm.phase === 'none' ? (
        <FadeIn index={1} style={{ gap: s('space2') }}>
          <Text variant="heading" accessibilityRole="header">
            この名前の記録は、まだありません
          </Text>
          <Text variant="body" color="inkSecondary">
            はじめて出会う名前のようです。口にしたら、いつものように残してみてください。
          </Text>
        </FadeIn>
      ) : null}
      {vm.phase === 'unreadable' ? (
        <FadeIn style={{ gap: s('space2') }}>
          <Text variant="heading" accessibilityRole="header">
            文字を読み取れませんでした
          </Text>
          <Text variant="body" color="inkSecondary">
            ラベルを正面から、明るいところで撮ってみてください。縦書きや筆の文字は、読めないことがあります。
          </Text>
        </FadeIn>
      ) : null}
      <FadeIn
        index={3}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: s('space6'),
          rowGap: s('space3'),
        }}
      >
        <TextLink variant="subhead" onPress={onRetake}>
          撮り直す
        </TextLink>
        <TextLink variant="subhead" onPress={() => onSearch?.(word)}>
          {word ? `「${word}」で探す` : '言葉で探す'}
        </TextLink>
      </FadeIn>
    </ScrollView>
  )
}

/** Props of LabelSearchScreen. */
export interface LabelSearchScreenProps extends LabelSearchHandlers {
  readonly vm: LabelSearchVM
}

/**
 * ラベルで探す (a full-screen cover, always dark): aim at a label or a bag, the frame closes in on
 * it, the shutter reads the words, and the records with the same name come up under the photo.
 * The photo is only read, never kept.
 */
export function LabelSearchScreen(props: LabelSearchScreenProps) {
  const theme = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={theme.highContrast}
      textScale={theme.textScale}
      reduceMotion={theme.reduceMotion}
    >
      <LabelSearchBody {...props} />
    </ThemeProvider>
  )
}

/** A full-screen cover always has its close button, even where nothing is wired (gallery). */
function noop() {}

/** The dark body of ラベルで探す. */
function LabelSearchBody(props: LabelSearchScreenProps) {
  const { vm } = props
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const width = useScreenWidth()
  const scale = useTextScale()
  const result =
    vm.phase === 'found' || vm.phase === 'none' || vm.phase === 'unreadable'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={props.onClose ?? noop} title="ラベルで探す" />
      <View style={{ height: insets.top + navBarHeight }} />
      <Finder vm={vm} width={width} compactHeight={scale >= 1.6 ? 260 : 300} />
      {result ? <LabelResult {...props} /> : <AimControls {...props} />}
    </View>
  )
}
