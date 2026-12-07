import { quietMotion } from '@hinami/design'
import { Image } from 'expo-image'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { GlassIconButton, TextLink } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { FadeIn, PressableScale, useAnimatedTo } from '../../components/Motion'
import { NavBar, useNavBarSpace } from '../../components/NavBar'
import { photoUri } from '../../components/Photo'
import {
  HeadingGroup,
  placeFinder,
  useBottomEdge,
  useScreenWidth,
} from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { lineHeightOf, Text } from '../../components/Text'
import {
  ThemeProvider,
  useSpace,
  useTextScale,
  useTheme,
} from '../../theme/theme'
import { qty } from './format'
import { linkInRow, MealHitRow, NameRow } from './SearchScreen'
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

/** Size of each photo corner of the frame. */
const cornerSize = 24

/** How far the corners close in while the words are read. */
const tightenBy = 9

/** How long the corners take to close in (slow: reading takes a moment). */
const tightenMs = 1400

/** Which corner of the frame. */
type CornerAt = 'tl' | 'tr' | 'bl' | 'br'

/** Triangle of each photo corner, legs along the frame's two edges. */
const cornerPath: Readonly<Record<CornerAt, string>> = {
  tl: `M0 0H${cornerSize}L0 ${cornerSize}Z`,
  tr: `M${cornerSize} 0H0L${cornerSize} ${cornerSize}Z`,
  bl: `M0 ${cornerSize}H${cornerSize}L0 0Z`,
  br: `M${cornerSize} ${cornerSize}H0L${cornerSize} 0Z`,
}

/** Which way each corner moves when the frame tightens. */
const cornerSign: Readonly<Record<CornerAt, readonly [number, number]>> = {
  tl: [1, 1],
  tr: [-1, 1],
  bl: [1, -1],
  br: [-1, -1],
}

/**
 * The four corners of the finder frame, drawn as album photo corners (the small triangles that
 * hold a print on the page): white while aiming, gold once the label is found. While the words
 * are read they close in slowly, as if holding the label to read it; nothing sweeps across.
 */
function Corners({
  found,
  reading,
}: {
  /** 0..1: from white (aiming) to gold (found). */
  readonly found: Animated.Value
  readonly reading: boolean
}) {
  const { colors, reduceMotion } = useTheme()
  const tight = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) return
    Animated.timing(tight, {
      toValue: reading ? 1 : 0,
      duration: reading ? tightenMs : quietMotion.exitMs,
      easing: reading ? Easing.out(Easing.quad) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [reading, reduceMotion, tight])
  const white = found.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
  const corner = (at: CornerAt) => {
    const [sx, sy] = cornerSign[at]
    const move = (sign: number) =>
      tight.interpolate({
        inputRange: [0, 1],
        outputRange: [0, sign * tightenBy],
      })
    const layer = (color: string, opacity: typeof white | typeof found) => (
      <Animated.View style={{ position: 'absolute', opacity }}>
        <Svg width={cornerSize} height={cornerSize} aria-hidden>
          <Path d={cornerPath[at]} fill={color} />
        </Svg>
      </Animated.View>
    )
    return (
      <Animated.View
        key={at}
        style={{
          position: 'absolute',
          width: cornerSize,
          height: cornerSize,
          left: at === 'tl' || at === 'bl' ? 0 : undefined,
          right: at === 'tr' || at === 'br' ? 0 : undefined,
          top: at === 'tl' || at === 'tr' ? 0 : undefined,
          bottom: at === 'bl' || at === 'br' ? 0 : undefined,
          transform: [{ translateX: move(sx) }, { translateY: move(sy) }],
        }}
      >
        {layer('rgba(255, 255, 255, 0.88)', white)}
        {layer(colors.gold, found)}
      </Animated.View>
    )
  }
  return <>{(['tl', 'tr', 'bl', 'br'] as const).map(corner)}</>
}

/** Props of the viewfinder. */
interface FinderProps {
  readonly vm: LabelSearchVM
  readonly width: number
  readonly compactHeight: number
  /** Height of the bar lying on the photo (a short screen), to darken under its title. */
  readonly underBar?: number
}

/**
 * The shade at the top of the finder where the bar lies on the photo, so the title reads on any
 * label (the darkening gradient tokens.md allows for words on photos).
 * @returns Gradient that takes no touches.
 */
function BarShade({ height }: { readonly height: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}
    >
      <Svg width="100%" height={height} aria-hidden>
        <Defs>
          <LinearGradient id="label-bar-shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.5} />
            <Stop offset="0.6" stopColor="#000" stopOpacity={0.3} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100%"
          height={height}
          fill="url(#label-bar-shade)"
        />
      </Svg>
    </View>
  )
}

/**
 * The viewfinder: the photo in 3:4, and the frame that closes in on the label once it is found.
 * After the shutter the window narrows and the results come up below; the photo keeps its scale.
 */
function Finder({ vm, width, compactHeight, underBar = 0 }: FinderProps) {
  const photoH = Math.round((width * 4) / 3)
  const result = hasResult(vm)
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
        <Corners found={p} reading={vm.phase === 'reading'} />
      </Animated.View>
      {underBar > 0 ? <BarShade height={underBar + 16} /> : null}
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

/** Size of the shutter (as in the OS camera). */
const shutterSize = 78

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
        width: shutterSize,
        height: shutterSize,
        borderRadius: shutterSize / 2,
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
  const edge = useBottomEdge()
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        gap: s('space4'),
        paddingBottom: edge,
      }}
    >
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

/** The pause between the words read, so they appear one by one as if being read. */
const wordStepMs = 160

/**
 * The words read from the label, appearing one by one in reading order; the chosen one is the
 * one the records are looked up by.
 */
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
        {words.map((w, i) => {
          const on = w === selected
          return (
            <FadeIn key={w} delay={i * wordStepMs} style={{ maxWidth: '100%' }}>
              <Pressable
                onPress={() => onWord?.(w)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${w}で探す`}
                hitSlop={4}
                style={({ pressed }) => ({
                  maxWidth: '100%',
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
            </FadeIn>
          )
        })}
      </View>
    </View>
  )
}

/** Whether ラベルで探す has its answer (found records, none yet, or not readable). */
function hasResult(vm: LabelSearchVM): boolean {
  return (
    vm.phase === 'found' || vm.phase === 'none' || vm.phase === 'unreadable'
  )
}

/**
 * How long the answer waits: what was found is laid after the words have appeared one by one.
 * @param vm - ラベルで探す.
 * @returns Milliseconds.
 */
function answerDelay(vm: LabelSearchVM): number {
  return vm.phase === 'unreadable' ? 0 : vm.words.length * wordStepMs
}

/**
 * The answer: the words read, then the records found, none yet, or not readable. Its parts are
 * laid in the parent's column (the gap between them is the parent's).
 * @returns Parts of the answer.
 */
function LabelAnswer({
  vm,
  onWord,
  onItem,
  onMeal,
}: { readonly vm: LabelSearchVM } & LabelSearchHandlers) {
  const s = useSpace()
  const after = answerDelay(vm)
  return (
    <>
      {vm.phase !== 'unreadable' ? (
        <FadeIn>
          <WordChips words={vm.words} selected={vm.selected} onWord={onWord} />
        </FadeIn>
      ) : null}
      {vm.phase === 'found' ? (
        <FadeIn delay={after} style={{ gap: s('space4') }}>
          <Text variant="heading" accessibilityRole="header">
            {`前にも${qty(vm.count, '回')}、残しています`}
          </Text>
          {vm.names.map((n, i) => (
            <FadeIn key={n.key} index={i + 1} delay={after}>
              <NameRow hit={n} onPress={onItem} />
            </FadeIn>
          ))}
          {vm.meals.map((m, i) => (
            <FadeIn key={m.mealId} index={i + 1} delay={after}>
              <MealHitRow meal={m} onPress={onMeal} size={56} />
            </FadeIn>
          ))}
        </FadeIn>
      ) : null}
      {vm.phase === 'none' ? (
        <FadeIn delay={after} style={{ gap: s('space2') }}>
          <HeadingGroup>
            <Text variant="heading" accessibilityRole="header">
              この名前の記録は、まだありません
            </Text>
            <Text variant="body" color="inkSecondary">
              はじめて出会う名前のようです。口にしたら、いつものように残してみてください。
            </Text>
          </HeadingGroup>
        </FadeIn>
      ) : null}
      {vm.phase === 'unreadable' ? (
        <FadeIn style={{ gap: s('space2') }}>
          <HeadingGroup>
            <Text variant="heading" accessibilityRole="header">
              文字を読み取れませんでした
            </Text>
            <Text variant="body" color="inkSecondary">
              ラベルを正面から、明るいところで撮ってみてください。縦書きや筆の文字は、読めないことがあります。
            </Text>
          </HeadingGroup>
        </FadeIn>
      ) : null}
    </>
  )
}

/**
 * The ways on from the answer: take the photo again, or search by the word in 検索.
 * @returns Links in a row.
 */
function LabelLinks({
  vm,
  onSearch,
  onRetake,
}: { readonly vm: LabelSearchVM } & LabelSearchHandlers) {
  const s = useSpace()
  const word = vm.selected ?? ''
  return (
    <FadeIn
      index={2}
      delay={answerDelay(vm)}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: s('space6'),
        rowGap: s('space3'),
      }}
    >
      <TextLink variant="subhead" onPress={onRetake} style={linkInRow}>
        撮り直す
      </TextLink>
      <TextLink
        variant="subhead"
        onPress={() => onSearch?.(word)}
        style={linkInRow}
      >
        {word ? `「${word}」で探す` : '言葉で探す'}
      </TextLink>
    </FadeIn>
  )
}

/** The answer under the narrowed viewfinder: found records, none yet, or not readable. */
function LabelResult(
  props: { readonly vm: LabelSearchVM } & LabelSearchHandlers,
) {
  const s = useSpace()
  const edge = useBottomEdge()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: s('space5'),
        paddingBottom: edge + s('space6'),
        gap: s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <LabelAnswer {...props} />
      <LabelLinks {...props} />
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
  const frame = useSafeAreaFrame()
  const navBarHeight = useNavBarSpace()
  const width = useScreenWidth()
  const scale = useTextScale()
  const s = useSpace()
  const edge = useBottomEdge()
  const result = hasResult(vm)
  // The shutter, the promise under it and the bottom edge: on a short screen the finder moves
  // up under the bar so these keep their room, and keeps its full width (小さな画面の決まり).
  const aimRoom =
    shutterSize + s('space4') * 2 + lineHeightOf('caption', scale) + edge
  const place = placeFinder(
    frame.height,
    insets.top,
    navBarHeight,
    Math.round((width * 4) / 3),
    aimRoom,
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={props.onClose ?? noop} title="ラベルで探す" />
      <View style={{ height: place.top }} />
      <Finder
        vm={vm}
        width={width}
        compactHeight={scale >= 1.6 ? 260 : 300}
        underBar={
          place.overlaid && navBarHeight > 0
            ? insets.top + navBarHeight - place.top
            : 0
        }
      />
      {result ? <LabelResult {...props} /> : <AimControls {...props} />}
    </View>
  )
}

/**
 * ラベルで探す on the iPhone Duo opened like a book (direction.md "広い画面", 全面を覆う画面): the
 * viewfinder on the left page at its full 3:4, and what was read on the right page, where the
 * right thumb reaches: the words, the records with the same name, and the ways on at the foot of
 * the page. Before the shutter, the right page says what will happen and holds the shutter at its
 * foot. The viewfinder does not narrow (the answer has its own page). × is the first button of
 * the side band, as on the closed Duo. Nothing lies on the fold. Always dark, as on an iPhone.
 */
export function LabelSearchSpread(props: LabelSearchScreenProps) {
  const theme = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={theme.highContrast}
      textScale={theme.textScale}
      reduceMotion={theme.reduceMotion}
    >
      <Spread
        left={<LabelFinderPage vm={props.vm} />}
        right={<LabelAnswerPage {...props} />}
      />
    </ThemeProvider>
  )
}

/**
 * The left page of ラベルで探す on a spread: the viewfinder across the page's width, in the middle
 * of its height.
 * @returns Page.
 */
function LabelFinderPage({ vm }: { readonly vm: LabelSearchVM }) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const width = useScreenWidth()
  const photoH = Math.round((width * 4) / 3)
  const top = Math.max(
    insets.top,
    Math.round((frame.height - insets.bottom - photoH) / 2),
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ height: top }} />
      <Finder vm={vm} width={width} compactHeight={photoH} />
    </View>
  )
}

/**
 * The right page of ラベルで探す on a spread: the title, then what will happen and the shutter
 * (before the shutter), or the answer and the ways on (after).
 * @returns Page.
 */
function LabelAnswerPage(
  props: { readonly vm: LabelSearchVM } & LabelSearchHandlers,
) {
  const { vm } = props
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  const edge = useBottomEdge()
  const result = hasResult(vm)
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={props.onClose ?? noop} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + navSpace + s('space2'),
          paddingHorizontal: 20,
          paddingBottom: s('space6'),
          gap: s('space6'),
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="title" accessibilityRole="header">
          ラベルで探す
        </Text>
        {result ? (
          <LabelAnswer {...props} />
        ) : (
          <Text variant="body" color="inkSecondary">
            ラベルや袋の文字を読んで、同じ名前の記録を探します。前にも口にしたものかが、その場で分かります。
          </Text>
        )}
      </ScrollView>
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: s('space3'),
          paddingBottom: edge,
          gap: s('space3'),
        }}
      >
        {result ? (
          <LabelLinks {...props} />
        ) : (
          <>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingLeft: 4,
                paddingRight: 8,
              }}
            >
              <View style={{ width: 64, alignItems: 'center', gap: 4 }}>
                <GlassIconButton
                  icon="photos"
                  label="写真から選んで探す"
                  onPress={props.onLibrary}
                  size={48}
                />
                <Text variant="caption2" maxScale={1.4}>
                  写真から
                </Text>
              </View>
              <Shutter
                onPress={props.onShutter}
                disabled={vm.phase === 'reading'}
              />
            </View>
            <Text variant="caption" color="inkSecondary">
              撮った写真は、記録に残りません。
            </Text>
          </>
        )}
      </View>
    </View>
  )
}
