import {
  type CapsuleLead,
  capsuleInset,
  quietMotion,
  stampSize,
} from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import type { StripVM } from '../screens/types'
import { useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Press } from './Motion'
import { AchievementStamp, DateStamp } from './Stamp'
import { StripPrints } from './StripPrints'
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
  // Only the stamps are round; prints, slips and text have corners (capsuleInset).
  let leadShape: CapsuleLead = 'corner'
  let lead: React.ReactNode = null
  let body: React.ReactNode = null
  let key: string = vm.type
  let a11y = ''
  if (vm.type === 'idle') {
    key = `idle-${vm.title}-${vm.when}`
    a11y = `${vm.label}、${vm.title}、${vm.when}`
    lead = (
      <StripPrints
        prints={vm.thumbs}
        visible={inline ? 1 : 2}
        anchor={!inline}
      />
    )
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
        <Text maxScale={stripTextCap} variant="subhead" numberOfLines={1}>
          <Text maxScale={stripTextCap} variant="name" bold>
            {vm.title}
          </Text>
          <Text maxScale={stripTextCap} variant="caption" color="inkSecondary">
            {`  ${vm.when}`}
          </Text>
        </Text>
      </>
    )
  } else if (vm.type === 'kept') {
    key = `kept-${vm.stampDate}-${vm.thumbs.length}-${vm.title}`
    // Without prints (a meal photo), the date stamp comes first.
    if (vm.thumbs.length === 0) leadShape = 'round'
    a11y = `残しました、${vm.title}`
    // The new print lands first, the earlier ones shift aside, and the ink date stamp is
    // pressed beside it.
    lead = (
      <StripPrints
        prints={vm.thumbs}
        visible={inline ? 1 : 2}
        anchor={!inline}
        kept={{
          date: vm.stampDate,
          trigger: key,
          onTouch: () => onStampTouch?.('ink'),
        }}
      />
    )
    body = (
      <Text maxScale={stripTextCap} variant="subhead" numberOfLines={1}>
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
  } else if (vm.type === 'unlock') {
    key = `unlock-${vm.stamp.id}`
    leadShape = 'round'
    a11y = `しるしを獲得しました、${vm.title}`
    // The red stamp is pressed over the ink date stamp, a little off, as a shrine stamp over
    // the brushed date in a goshuin book: both stay for the beat.
    lead = (
      <View
        style={{
          width: stampSize.stampStrip + 12,
          height: stampSize.stampStrip,
        }}
      >
        <DateStamp size={stampSize.stampStrip} date={vm.stamp.date ?? ''} />
        <Press
          trigger={key}
          weight="shu"
          onTouch={() => onStampTouch?.('shu')}
          style={{ position: 'absolute', left: 12, top: -3 }}
        >
          <AchievementStamp
            shape={vm.stamp.shape}
            size={stampSize.stampStrip}
            top={vm.stamp.top}
            date={vm.stamp.date}
            bottom={vm.stamp.bottom}
            tilt={vm.stamp.tilt + 8}
          />
        </Press>
      </View>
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
    body = (
      <Text maxScale={stripTextCap} variant="subhead" numberOfLines={1}>
        <Text maxScale={stripTextCap} variant="caption" color="shu">
          {'はじめて  '}
        </Text>
        <Text maxScale={stripTextCap} variant="name" bold>
          {`${vm.kindName}、お目見え`}
        </Text>
      </Text>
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
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingLeft: capsuleInset[inline ? 'inline' : 'regular'][leadShape],
        paddingRight: inline ? 4 : 6,
        height: '100%',
      }}
    >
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
          gap: 10,
          minWidth: 0,
        }}
      >
        {lead}
        <Swap k={key}>{body}</Swap>
      </Pressable>
      <CameraButton
        onPress={onCamera}
        onLongPress={onCameraLong}
        size={inline ? 34 : 42}
      />
    </View>
  )
}
