import type { Photo } from '@hinami/domain'
import { Image } from 'expo-image'
import { useMemo, useRef } from 'react'
import { Animated, PanResponder, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../components/Controls'
import { photoUri } from '../components/Photo'
import { useSpace, useTheme } from '../theme/theme'

/** Props of PhotoViewer. */
export interface PhotoViewerProps {
  readonly photo: Photo
  /** What VoiceOver reads for the photo (唐揚げの写真). */
  readonly label: string
  readonly onClose?: () => void
}

/** How far the photo is pulled down before it closes. */
const closeAfter = 90

/**
 * One photo, large, on black: what pressing a photo opens, as in the OS's Photos. Only the photo
 * and a way back; pulling it down closes it, and Reduce Motion skips the follow.
 */
export function PhotoViewer({ photo, label, onClose }: PhotoViewerProps) {
  const { reduceMotion } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  // The device's frame (on web, the phone drawn in the page, not the browser window).
  const { width, height } = useSafeAreaFrame()
  const pull = useRef(new Animated.Value(0)).current
  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          g.dy > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.4,
        onPanResponderMove: (_, g) => {
          if (!reduceMotion) pull.setValue(Math.max(0, g.dy))
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > closeAfter) {
            onClose?.()
            return
          }
          Animated.spring(pull, {
            toValue: 0,
            useNativeDriver: true,
          }).start()
        },
      }),
    [pull, onClose, reduceMotion],
  )
  const ratio = photo.width / photo.height
  const room = { w: width, h: height - insets.top - insets.bottom }
  const w = Math.min(room.w, room.h * ratio)
  const h = w / ratio
  const fade = pull.interpolate({
    inputRange: [0, 300],
    outputRange: [1, 0.4],
    extrapolate: 'clamp',
  })
  return (
    <Animated.View
      {...drag.panHandlers}
      style={{ flex: 1, backgroundColor: '#000000', opacity: fade }}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View style={{ transform: [{ translateY: pull }] }}>
          <Image
            source={photoUri(photo, w, h)}
            style={{ width: w, height: h }}
            contentFit="contain"
            transition={120}
            accessible
            accessibilityLabel={label}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </View>
      <View
        style={{
          position: 'absolute',
          top: insets.top + s('space2'),
          right: s('space4'),
        }}
      >
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      </View>
    </Animated.View>
  )
}
