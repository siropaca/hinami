import { capsuleInset, quietMotion, stampSize } from '@hinami/design'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  Pressable,
  View,
} from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import type { StripVM } from '../screens/types'
import { useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Press } from './Motion'
import { AchievementStamp } from './Stamp'
import { StripPrints, stripPrintsWidth } from './StripPrints'
import { Text } from './Text'

/** Where the OS put the strip: above the tab bar, or inline in the minimized tab bar. */
export type StripPlacement = 'regular' | 'inline'

/** Props of Strip. */
export interface StripProps {
  readonly vm: StripVM
  readonly placement?: StripPlacement
  readonly onPress?: () => void
  readonly onCamera?: () => void
  readonly onCameraLong?: () => void
  /** The moment a stamp touches the strip: fire the haptic here (light for ink, medium for shu). */
  readonly onStampTouch?: (weight: 'ink' | 'shu') => void
}

/** The OS fixes the strip's height, so its text grows only this far (it stays one line per row). */
const stripTextCap = 1.25

/** Size of the gold camera button in the strip above the tab bar. */
const cameraSize = 42

/** Gap between the prints and the words, and between the words and the camera. */
const stripGap = 10

/** Inset at the right of the strip, beside the camera. */
const stripRightInset = 6

/** What the strip keeps when its words do not all fit beside the prints. */
interface StripFit {
  /** Prints shown (1 or 2). */
  readonly prints: number
  /** The time stays beside the place's name. */
  readonly time: boolean
}

/** Everything, before the strip is measured. */
const fullFit: StripFit = { prints: 2, time: true }

/**
 * What the strip keeps when its content does not fit (a narrow strip, as on the iPhone Duo's
 * outer screen, or large text): the prints from the second go first, then the time. The place's
 * name, the best clue to which meal it is, is cut only after both (navigation.md "いまの食事の
 * 帯").
 * @param room - Width for the prints and the words.
 * @param thumbs - Prints there are.
 * @param stamped - The date stamp stands beside the prints (after a keep).
 * @param words - Width of the words, with the time or without it.
 * @returns What to show.
 */
function fitStrip(
  room: number,
  thumbs: number,
  stamped: boolean,
  words: (time: boolean) => number,
): StripFit {
  const fits = (prints: number, time: boolean) =>
    stripPrintsWidth(Math.min(prints, thumbs), stamped) +
      stripGap +
      words(time) <=
    room
  if (room <= 0 || fits(2, true)) return fullFit
  if (fits(1, true)) return { prints: 1, time: true }
  return { prints: 1, time: false }
}

/**
 * The width a part was laid out at, rounded up (0 until laid out).
 * @returns The width and the handler to put on the part's onLayout.
 */
function useLaidOutWidth(): readonly [number, (e: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.ceil(e.nativeEvent.layout.width)
    setWidth((prev) => (prev === w ? prev : w))
  }, [])
  return [width, onLayout]
}

/**
 * Words drawn unseen at their natural width, to measure what the strip can hold. Hidden from
 * touch and from VoiceOver.
 * @returns Unseen layer.
 */
function Unseen({ children }: { readonly children: ReactNode }) {
  // A clip of no size around a wide layer: the words lay out at their own width, and the layer
  // widens nothing around the strip.
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        overflow: 'hidden',
        opacity: 0,
      }}
    >
      <View style={{ width: 1000, alignItems: 'flex-start' }}>{children}</View>
    </View>
  )
}

/**
 * Fades the text in when the strip's content changes.
 * @returns Animated wrapper.
 */
function Swap({
  children,
  k,
}: {
  readonly children: React.ReactNode
  readonly k: string
}) {
  const v = useRef(new Animated.Value(0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: replay when the key changes
  useEffect(() => {
    v.setValue(0)
    Animated.timing(v, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start()
  }, [k])
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] })
  return (
    <Animated.View
      style={{ flex: 1, minWidth: 0, opacity: v, transform: [{ translateY }] }}
    >
      {children}
    </Animated.View>
  )
}

/**
 * The gold camera button: tap to take a photo, long-press to keep without a photo.
 * @returns The button.
 */
export function CameraButton({
  onPress,
  onLongPress,
  size = 42,
}: {
  readonly onPress?: () => void
  readonly onLongPress?: () => void
  readonly size?: number
}) {
  const { colors, reduceMotion } = useTheme()
  const ring = useRef(new Animated.Value(0)).current
  const ringSize = size + 10
  const r = ringSize / 2 - 1.5
  const length = 2 * Math.PI * r
  // The ring is driven through state (not an animated SVG prop), which works the same on web.
  const [filled, setFilled] = useState(0)
  useEffect(() => {
    const id = ring.addListener(({ value }) => setFilled(value))
    return () => ring.removeListener(id)
  }, [ring])
  const ringOpacity = ring.interpolate({
    inputRange: [0, 0.05, 1],
    outputRange: [0, 1, 1],
  })
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {reduceMotion ? null : (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: ringSize,
            height: ringSize,
            opacity: ringOpacity,
          }}
        >
          <Svg width={ringSize} height={ringSize} aria-hidden>
            <Circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={r}
              fill="none"
              stroke={colors.gold}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={[length, length]}
              strokeDashoffset={length * (1 - filled)}
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            />
          </Svg>
        </Animated.View>
      )}
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => {
          ring.setValue(0)
          // A tap shows nothing: the ring starts only once the finger stays.
          Animated.timing(ring, {
            toValue: 1,
            delay: quietMotion.longPressDelayMs,
            duration: quietMotion.longPressMs,
            easing: Easing.linear,
            useNativeDriver: false,
          }).start()
        }}
        onPressOut={() => {
          Animated.timing(ring, {
            toValue: 0,
            duration: 160,
            useNativeDriver: false,
          }).start()
        }}
        delayLongPress={quietMotion.longPressDelayMs + quietMotion.longPressMs}
        accessibilityRole="button"
        accessibilityLabel="撮って残す"
        accessibilityHint="長押しで、写真なしで残します"
        accessibilityActions={[{ name: 'longpress', label: '写真なしで残す' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'longpress') onLongPress?.()
        }}
        hitSlop={8}
        style={({ pressed }) => ({
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.gold,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pressed ? 0.94 : 1 }],
          boxShadow:
            '0 6px 16px rgba(22, 19, 15, 0.22), inset 0 0 0 0.75px rgba(255,255,255,0.3)',
        })}
      >
        <Icon name="camera" size={Math.round(size * 0.52)} color="onGold" />
      </Pressable>
    </View>
  )
}

/**
 * The content of いまの食事の帯. The OS gives the glass and the height; this draws what is
 * inside: the last prints and where they were kept, or the stamp pressed just now.
 */
export function Strip({
  vm,
  placement = 'regular',
  onPress,
  onCamera,
  onCameraLong,
  onStampTouch,
}: StripProps) {
  const inline = placement === 'inline'
  const [rowWidth, onRow] = useLaidOutWidth()
  const [labelWidth, onLabel] = useLaidOutWidth()
  const [titleWidth, onTitle] = useLaidOutWidth()
  const [whenWidth, onWhen] = useLaidOutWidth()
  const [keptWidth, onKept] = useLaidOutWidth()
  // What is left for the prints and the words once the insets, the camera and its gap are taken.
  const room =
    rowWidth > 0
      ? rowWidth -
        capsuleInset.regular -
        stripRightInset -
        cameraSize -
        stripGap
      : 0
  let lead: React.ReactNode = null
  let body: React.ReactNode = null
  let unseen: React.ReactNode = null
  let key: string = vm.type
  let a11y = ''
  if (vm.type === 'idle') {
    key = `idle-${vm.title}-${vm.when}`
    a11y = `${vm.label}、${vm.title}、${vm.when}`
    const fit = inline
      ? fullFit
      : fitStrip(room, vm.thumbs.length, false, (time) =>
          Math.max(labelWidth, titleWidth + (time ? 6 + whenWidth : 0)),
        )
    lead = (
      <StripPrints
        prints={vm.thumbs}
        visible={inline ? 1 : fit.prints}
        anchor={!inline}
      />
    )
    if (!inline) {
      unseen = (
        <Unseen>
          <Text maxScale={stripTextCap} variant="caption2" onLayout={onLabel}>
            {vm.label}
          </Text>
          <Text maxScale={stripTextCap} variant="name" bold onLayout={onTitle}>
            {vm.title}
          </Text>
          <Text maxScale={stripTextCap} variant="caption" onLayout={onWhen}>
            {vm.when}
          </Text>
        </Unseen>
      )
    }
    body = inline ? (
      <Text maxScale={stripTextCap} variant="footnote" numberOfLines={1}>
        {vm.title}
      </Text>
    ) : (
      <>
        <Text
          maxScale={stripTextCap}
          variant="caption2"
          color="inkSecondary"
          numberOfLines={1}
        >
          {vm.label}
        </Text>
        {/* Only the place is cut, and only once the time has gone (fitStrip). */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text
            maxScale={stripTextCap}
            variant="name"
            bold
            numberOfLines={1}
            style={{ flexShrink: 1 }}
          >
            {vm.title}
          </Text>
          {fit.time ? (
            <Text
              maxScale={stripTextCap}
              variant="caption"
              color="inkSecondary"
              numberOfLines={1}
              style={{ marginLeft: 6, flexShrink: 0 }}
            >
              {vm.when}
            </Text>
          ) : null}
        </View>
      </>
    )
  } else if (vm.type === 'kept') {
    key = `kept-${vm.stampDate}-${vm.thumbs.length}-${vm.title}`
    a11y = `残しました、${vm.title}`
    const fit = inline
      ? fullFit
      : fitStrip(room, vm.thumbs.length, true, () => keptWidth)
    // The new print lands first, the earlier ones shift aside, and the ink date stamp is
    // pressed beside it.
    lead = (
      <StripPrints
        prints={vm.thumbs}
        visible={inline ? 1 : fit.prints}
        anchor={!inline}
        kept={{
          date: vm.stampDate,
          trigger: key,
          onTouch: () => onStampTouch?.('ink'),
        }}
      />
    )
    const words = (
      lines?: number,
      onLayout?: (e: LayoutChangeEvent) => void,
    ) => (
      <Text
        maxScale={stripTextCap}
        variant="subhead"
        numberOfLines={lines}
        onLayout={onLayout}
      >
        <Text maxScale={stripTextCap} variant="name" bold>
          {vm.count && vm.count > 1
            ? `${vm.count}件を残しました`
            : '残しました'}
        </Text>
        {vm.short ? null : (
          <Text maxScale={stripTextCap} variant="footnote" color="inkSecondary">
            {`  ${vm.title}`}
          </Text>
        )}
      </Text>
    )
    body = words(1)
    if (!inline) unseen = <Unseen>{words(undefined, onKept)}</Unseen>
  } else if (vm.type === 'unlock') {
    key = `unlock-${vm.stamp.id}`
    a11y = `しるしを獲得しました、${vm.title}`
    // The red stamp alone takes the place of the ink date stamp of 残しました. Pressed over it
    // (as a shrine stamp over the date in a goshuin book), the two tangled at this size and read
    // as neither.
    lead = (
      <Press trigger={key} weight="shu" onTouch={() => onStampTouch?.('shu')}>
        <AchievementStamp
          shape={vm.stamp.shape}
          size={stampSize.stampStrip}
          subject={vm.stamp.subject}
          date={vm.stamp.date}
          bottom={vm.stamp.bottom}
          tilt={vm.stamp.tilt}
        />
      </Press>
    )
    body = (
      <>
        <Text
          maxScale={stripTextCap}
          variant="caption2"
          color="shu"
          numberOfLines={1}
        >
          しるしを獲得しました
        </Text>
        <Text maxScale={stripTextCap} variant="name" bold numberOfLines={1}>
          {vm.title}
        </Text>
      </>
    )
  } else if (vm.type === 'firstKind') {
    key = `first-${vm.kindName}`
    a11y = `はじめて、${vm.kindName}、お目見え`
    // The word in shu and the line apart by a clear gap, not by spaces (which shrink with the
    // small word's size).
    body = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
        <Text maxScale={stripTextCap} variant="caption" color="shu">
          はじめて
        </Text>
        <Text
          maxScale={stripTextCap}
          variant="name"
          bold
          numberOfLines={1}
          style={{ flexShrink: 1 }}
        >
          {`${vm.kindName}、お目見え`}
        </Text>
      </View>
    )
  } else {
    a11y = 'まだ記録はありません'
    body = (
      <Text
        maxScale={stripTextCap}
        variant="footnote"
        color="inkSecondary"
        numberOfLines={1}
      >
        食べたもの、飲んだものを撮って残せます
      </Text>
    )
  }
  return (
    <View
      onLayout={onRow}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: stripGap,
        paddingLeft: capsuleInset[inline ? 'inline' : 'regular'],
        paddingRight: inline ? 4 : stripRightInset,
        height: '100%',
      }}
    >
      {unseen}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityHint="いまの食事のシートを開きます"
        accessibilityLiveRegion="polite"
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: stripGap,
          minWidth: 0,
        }}
      >
        {lead}
        <Swap k={key}>{body}</Swap>
      </Pressable>
      <CameraButton
        onPress={onCamera}
        onLongPress={onCameraLong}
        size={inline ? 34 : cameraSize}
      />
    </View>
  )
}
