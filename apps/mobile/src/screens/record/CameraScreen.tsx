import { photo as photoRatio, quietMotion, screenMargin } from '@hinami/design'
import { Image } from 'expo-image'
import { type RefObject, useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  type HostInstance,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { GlassIconButton, PrimaryButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PressableScale } from '../../components/Motion'
import { NavBar } from '../../components/NavBar'
import { type SideBand, useSideBand } from '../../components/PhoneFrame'
import { photoUri } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { bottomEdge, HeadingGroup, placeFinder } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { DateStamp } from '../../components/Stamp'
import { stripPrintSize } from '../../components/StripPrints'
import {
  measureInWindow,
  measureStripPrint,
  type WindowBox,
} from '../../components/stripAnchor'
import { stripFrame, stripHeight } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { ThumbVM } from '../types'
import { DarkTheme, JoinPill } from './parts'
import type { CameraVM } from './types'

/** Props of CameraScreen. */
export interface CameraScreenProps {
  readonly vm: CameraVM
  readonly onClose?: () => void
  /**
   * Called when the shot has been taken. With the strip in view, the shot first flies into the
   * strip's first print, so the record lands where 残しました will be stamped.
   */
  readonly onShutter?: () => void
  readonly onLibrary?: () => void
  readonly onNoPhoto?: () => void
  readonly onSettings?: () => void
  /** Fly the shot into the strip (off on the lock screen, where there is no strip). */
  readonly flyToStrip?: boolean
}

/** Height of the bar above the viewfinder. */
const barHeight = 52

/** Size of the shutter. */
const shutterSize = 78

/** Room above and below the shutter row, at the least (a short screen). */
const shutterRoom = 20

/** How far the finder's corner marks stay in from its edges. */
const cornerInset = 14

/** Where the shot lands: the center of the strip's first print and its size. */
interface FlightTarget {
  readonly x: number
  readonly y: number
  readonly size: number
}

/**
 * Where the strip's first print sits when it cannot be measured (the gallery, or no strip in
 * view): computed from where the strip is placed (over the tab bar, or at the bottom of the page
 * when the bars are in the side band).
 * @param width - Screen width.
 * @param height - Screen height.
 * @param bottomInset - Safe area bottom.
 * @param band - The side band, if the bars are there.
 * @returns Center and size of the print.
 */
function fallbackTarget(
  width: number,
  height: number,
  bottomInset: number,
  band?: SideBand,
): FlightTarget {
  const strip = stripFrame(width, bottomInset, band)
  return {
    x: Math.min(strip.left + 10 + stripPrintSize / 2, width / 2),
    y: height - strip.bottom - stripHeight / 2,
    size: stripPrintSize,
  }
}

/**
 * Measures where the shot should land: the strip's first print as it is on the screen now,
 * relative to the camera (the strip moves when the tab bar shrinks).
 * @param camera - The camera's root view.
 * @returns The target, or undefined to use the fallback.
 */
async function measureTarget(
  camera: HostInstance | null,
): Promise<FlightTarget | undefined> {
  const [print, root] = await Promise.all([
    measureStripPrint(),
    measureInWindow(camera),
  ])
  if (!print || !root) return undefined
  return {
    x: print.x - root.x + print.width / 2,
    y: print.y - root.y + print.height / 2,
    size: print.width,
  }
}

/**
 * The four corner marks of the viewfinder, like the paper corners that hold a print in an album.
 * They ease in when the camera opens.
 * @returns Marks over the viewfinder.
 */
function AlbumCorners({
  width,
  height,
  insetX = cornerInset,
  insetY = cornerInset,
  insetTop = insetY,
  arm = 22,
  dim,
}: {
  readonly width: number
  readonly height: number
  readonly insetX?: number
  readonly insetY?: number
  /** The top marks, when the bar lies on the finder (a short screen): below the bar. */
  readonly insetTop?: number
  readonly arm?: number
  /** Dim outside the frame (the name photo frames a label). */
  readonly dim?: boolean
}) {
  const { colors, reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once on mount
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 360,
      delay: 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [])
  const scale = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 1 : 1.05, 1],
  })
  const i = insetX
  const t = insetTop
  const r = width - insetX
  const b = height - insetY
  const scrim = 'rgba(0,0,0,0.38)'
  const d = [
    `M${i} ${t + arm}V${t}H${i + arm}`,
    `M${r - arm} ${t}H${r}V${t + arm}`,
    `M${r} ${b - arm}V${b}H${r - arm}`,
    `M${i + arm} ${b}H${i}V${b - arm}`,
  ].join('')
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        inset: 0,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.8] }),
        transform: [{ scale }],
      }}
    >
      <Svg width={width} height={height} aria-hidden>
        {dim ? (
          <Path
            d={`M0 0H${width}V${height}H0Z M${i} ${t}V${b}H${r}V${t}Z`}
            fill={scrim}
            fillRule="evenodd"
          />
        ) : null}
        <Path
          d={d}
          stroke={colors.ink}
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  )
}

/**
 * The 1× · 2× choice on glass. 2× keeps plates from bending at the edges, which suits food.
 * @returns Zoom pill.
 */
function ZoomPill({
  zoom,
  onZoom,
}: {
  readonly zoom: 1 | 2
  readonly onZoom: (z: 1 | 2) => void
}) {
  const { appearance } = useTheme()
  const pill =
    appearance === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)'
  return (
    <Glass
      interactive
      style={{ flexDirection: 'row', borderRadius: 20, padding: 3, gap: 2 }}
    >
      {([1, 2] as const).map((z) => {
        const on = z === zoom
        return (
          <Pressable
            key={z}
            onPress={() => onZoom(z)}
            accessibilityRole="button"
            accessibilityLabel={`${z} 倍`}
            accessibilityState={{ selected: on }}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? pill : 'transparent',
            }}
          >
            <Text
              variant="caption"
              color={on ? 'gold' : 'ink'}
              allowFontScaling={false}
              style={{ fontWeight: '600', fontSize: 12, lineHeight: 15 }}
            >
              {`${z}×`}
            </Text>
          </Pressable>
        )
      })}
    </Glass>
  )
}

/**
 * A round glass button with a short label under it (写真から, 写真なし).
 * @returns Button.
 */
function SideButton({
  icon,
  label,
  hint,
  onPress,
}: {
  readonly icon: 'photos' | 'edit'
  readonly label: string
  readonly hint: string
  readonly onPress?: () => void
}) {
  return (
    <View style={{ width: 72, alignItems: 'center', gap: 6 }}>
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
      >
        <Glass interactive style={{ width: 52, height: 52, borderRadius: 26 }}>
          <View
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={icon} size={22} color="ink" />
          </View>
        </Glass>
      </PressableScale>
      <Text
        variant="caption2"
        color="inkSecondary"
        allowFontScaling={false}
        importantForAccessibility="no"
        style={{ fontSize: 11, lineHeight: 14 }}
      >
        {label}
      </Text>
    </View>
  )
}

/**
 * The shutter: a ring and a disc in the light ink. The disc sinks while held.
 * @returns Shutter.
 */
function Shutter({
  disabled,
  onPress,
  label,
}: {
  readonly disabled?: boolean
  readonly onPress?: () => void
  readonly label: string
}) {
  const { colors } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  const to = (value: number) =>
    Animated.spring(v, {
      toValue: value,
      useNativeDriver: true,
      stiffness: 520,
      damping: 32,
    }).start()
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] })
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={{
        width: shutterSize,
        height: shutterSize,
        borderRadius: shutterSize / 2,
        borderWidth: 3.5,
        borderColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : 1,
      }}
    >
      <Animated.View
        style={{
          width: shutterSize - 16,
          height: shutterSize - 16,
          borderRadius: (shutterSize - 16) / 2,
          backgroundColor: colors.ink,
          transform: [{ scale }],
        }}
      />
    </Pressable>
  )
}

/**
 * The flash switch on glass.
 * @returns Switch.
 */
function FlashButton({
  on,
  onToggle,
}: {
  readonly on: boolean
  readonly onToggle: () => void
}) {
  return (
    <Glass interactive style={{ width: 44, height: 44, borderRadius: 22 }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="switch"
        accessibilityLabel="フラッシュ"
        accessibilityState={{ checked: on }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="flash" size={20} color={on ? 'gold' : 'ink'} />
      </Pressable>
    </Glass>
  )
}

/**
 * Shown in place of the viewfinder when the camera is not allowed: what still works, and the
 * way to the OS settings (settings.md: the permission lives in the OS settings).
 * @returns Notice.
 */
function CameraDenied({ onSettings }: { readonly onSettings?: () => void }) {
  const { colors } = useTheme()
  // Scrolls inside the viewfinder, so the largest text sizes are never cut by its frame.
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface }}
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 36,
        paddingVertical: 24,
        gap: 14,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Icon name="camera" size={34} color="inkSecondary" />
      <HeadingGroup>
        <Text variant="heading" align="center" accessibilityRole="header">
          カメラを使えません
        </Text>
        <Text variant="subhead" color="inkSecondary" align="center">
          設定で HINAMI
          にカメラを許可すると、ここで撮れます。写真から選んだり、写真なしで残したりもできます。
        </Text>
      </HeadingGroup>
      <View style={{ marginTop: 6, alignSelf: 'stretch' }}>
        <PrimaryButton label="設定を開く" onPress={onSettings} />
      </View>
    </ScrollView>
  )
}

/**
 * HINAMI's camera. Always dark. A 3:4 viewfinder (the ratio it captures), which meal the shot
 * joins on top, and the shutter between 写真から (left) and 写真なし (right). The shutter
 * keeps the record at once (撮ったら残る): the frame flashes softly, then the shot flies to the
 * strip's real first print, trimmed on the way from 3:4 to a square print of the same size, as
 * the camera fades. It lands as the strip's first print, and the ink date stamp is pressed
 * beside it (StripPrints).
 * Production: expo-camera (CameraView, 4:3 picture size, zoom). The shutter asks for nothing:
 * saving the shot to the device's photos (expo-media-library) is off until it is turned on in
 * settings (写真を端末に保存する), and the OS asks there.
 */
export function CameraScreen(props: CameraScreenProps) {
  return (
    <DarkTheme>
      <CameraBody {...props} />
    </DarkTheme>
  )
}

/**
 * The camera drawn inside the dark theme.
 * @returns Camera.
 */
function CameraBody({
  vm,
  onClose,
  onShutter,
  onLibrary,
  onNoPhoto,
  onSettings,
  flyToStrip = true,
}: CameraScreenProps) {
  const { colors, reduceMotion } = useTheme()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const [flash, setFlash] = useState(false)
  const [zoom, setZoom] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
  const root = useRef<HostInstance>(null)
  const shot = useRef(new Animated.Value(0)).current
  const blink = useRef(new Animated.Value(0)).current
  const zoomV = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(zoomV, {
      toValue: zoom,
      duration: reduceMotion ? 0 : quietMotion.slideMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [zoom, reduceMotion, zoomV])

  const band = useSideBand()
  const W = frame.width
  const edge = bottomEdge(insets.bottom)
  // The 3:4 finder always spans the full width. On a short screen it moves up under the bar
  // (the bar's glass lies on the photo) rather than shrinking by height, which would leave
  // black bars at its sides (小さな画面の決まり).
  const vfW = W
  const vfH = W / photoRatio.photoCapture
  const place = placeFinder(
    frame.height,
    insets.top,
    barHeight + 8,
    vfH,
    edge + shutterSize + shutterRoom * 2,
  )
  const top = place.top
  const vfLeft = 0
  // With the bar on the photo, the top corner marks go below it.
  const cornerTop = place.overlaid
    ? Math.max(cornerInset, insets.top + barHeight - top + 10)
    : cornerInset
  const fly = flyToStrip && vm.mode === 'item' && !vm.locked
  // Where the shot lands, in camera points. Set just before the flight from the strip's real
  // position; the fallback is the strip's place above the tab bar.
  const fallback = fallbackTarget(W, frame.height, insets.bottom, band)
  const dx = useRef(new Animated.Value(0)).current
  const dy = useRef(new Animated.Value(0)).current
  const shrink = useRef(new Animated.Value(0)).current

  /** Points the flight at a target (offsets from the viewfinder's center, and the end size). */
  function aimAt(t: FlightTarget) {
    dx.setValue(t.x - (vfLeft + vfW / 2))
    dy.setValue(t.y - (top + vfH / 2))
    shrink.setValue(t.size / vfW - 1)
  }

  const shoot = () => {
    if (busy || vm.permission === 'denied') return
    setBusy(true)
    const flashIn = Animated.timing(blink, {
      toValue: 1,
      duration: 50,
      useNativeDriver: true,
    })
    const flashOut = Animated.timing(blink, {
      toValue: 0,
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    })
    const away = Animated.timing(shot, {
      toValue: 1,
      duration: reduceMotion ? 220 : 480,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    })
    const done = () => {
      setBusy(false)
      onShutter?.()
    }
    if (!fly) {
      Animated.sequence([flashIn, flashOut]).start(done)
      return
    }
    aimAt(fallback)
    // Measure while the frame flashes, then fly (the measurement never holds the shot back).
    const aimed = measureTarget(root.current).then((t) => {
      if (t) aimAt(t)
    })
    flashIn.start(() => {
      flashOut.start()
      aimed.finally(() => away.start(done))
    })
  }

  const chrome = shot.interpolate({
    inputRange: [0, 0.25],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  })
  const backdrop = shot.interpolate({
    inputRange: [0, 0.2, 0.8],
    outputRange: [1, 1, 0],
    extrapolate: 'clamp',
  })
  // On the way, the 3:4 frame is trimmed to a square (the print the strip holds): the frame's
  // height shrinks while its content is scaled back, so the picture is cut, never squeezed.
  const square = vfW / vfH
  const cropY = shot.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, square, square],
  })
  const uncropY = Animated.divide(1, cropY)
  const flyTransform = reduceMotion
    ? []
    : [
        { translateX: Animated.multiply(shot, dx) },
        { translateY: Animated.multiply(shot, dy) },
        { scale: Animated.add(1, Animated.multiply(shot, shrink)) },
        { scaleY: cropY },
      ]
  // With Reduce Motion the shot does not travel: it fades where it was.
  const shotOpacity = reduceMotion
    ? shot.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
    : 1
  const shutterLabel =
    vm.mode === 'namePhoto' ? '名前を読む写真を撮る' : '撮って残す'

  return (
    <View ref={root} collapsable={false} style={{ flex: 1 }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.paper,
          opacity: fly ? backdrop : 1,
        }}
      />

      <Animated.View
        style={{
          position: 'absolute',
          top: insets.top,
          left: 0,
          right: 0,
          height: barHeight,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          opacity: chrome,
          zIndex: 5,
        }}
      >
        {vm.mode === 'item' ? (
          <FlashButton on={flash} onToggle={() => setFlash((f) => !f)} />
        ) : (
          <View style={{ width: 44 }} />
        )}
        <View style={{ flex: 1, alignItems: 'center' }}>
          {vm.keptStamp ? (
            <Glass style={{ borderRadius: 24, minHeight: 44 }}>
              <View
                accessible
                accessibilityLabel="残しました。ロックを解除すると、日々で見られます"
                accessibilityLiveRegion="polite"
                style={{
                  minHeight: 44,
                  paddingLeft: 6,
                  paddingRight: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <DateStamp size={34} date={vm.keptStamp} />
                <View>
                  <Text
                    variant="footnote"
                    style={{ fontWeight: '600' }}
                    maxFontSizeMultiplier={1.3}
                  >
                    残しました
                  </Text>
                  <Text
                    variant="caption2"
                    color="inkSecondary"
                    maxFontSizeMultiplier={1.3}
                  >
                    開くと日々で見られます
                  </Text>
                </View>
              </View>
            </Glass>
          ) : (
            <JoinPill
              join={vm.forName ? { ...vm.join, title: vm.forName } : vm.join}
              icon={vm.locked ? 'lock' : undefined}
            />
          )}
        </View>
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={{
          position: 'absolute',
          top,
          left: vfLeft,
          width: vfW,
          height: vfH,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          opacity: fly ? shotOpacity : 1,
          transform: fly ? flyTransform : [],
        }}
      >
        {vm.permission === 'denied' ? (
          <CameraDenied onSettings={onSettings} />
        ) : (
          <Animated.View
            style={{
              position: 'absolute',
              inset: 0,
              transform: fly && !reduceMotion ? [{ scaleY: uncropY }] : [],
            }}
          >
            <Animated.View
              style={{
                position: 'absolute',
                inset: 0,
                transform: [{ scale: zoomV }],
              }}
            >
              <Image
                source={photoUri(vm.preview, vfW, vfH)}
                style={{ width: vfW, height: vfH }}
                contentFit="cover"
                transition={160}
                accessible
                accessibilityLabel="カメラのプレビュー"
              />
            </Animated.View>
            {vm.mode === 'namePhoto' ? (
              <AlbumCorners
                width={vfW}
                height={vfH}
                insetX={vfW * 0.16}
                insetY={vfH * 0.24}
                arm={26}
                dim
              />
            ) : (
              <AlbumCorners width={vfW} height={vfH} insetTop={cornerTop} />
            )}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: colors.ink,
                opacity: blink.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.55],
                }),
              }}
            />
            <Animated.View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 14,
                alignItems: 'center',
                opacity: chrome,
              }}
            >
              {vm.mode === 'namePhoto' ? (
                <Glass
                  style={{
                    borderRadius: 18,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                  }}
                >
                  <Text
                    variant="footnote"
                    align="center"
                    maxFontSizeMultiplier={1.3}
                  >
                    ラベル・札・包装を枠に入れてください
                  </Text>
                </Glass>
              ) : (
                <ZoomPill zoom={zoom} onZoom={setZoom} />
              )}
            </Animated.View>
          </Animated.View>
        )}
      </Animated.View>

      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: top + vfH,
          bottom: edge,
          paddingHorizontal: 28,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: chrome,
        }}
      >
        {vm.locked ? (
          <View style={{ width: 72 }} />
        ) : (
          <SideButton
            icon="photos"
            label="写真から"
            hint="端末の写真から選んで残します"
            onPress={onLibrary}
          />
        )}
        <Shutter
          label={shutterLabel}
          onPress={shoot}
          disabled={vm.permission === 'denied'}
        />
        {vm.locked || vm.mode === 'namePhoto' ? (
          <View style={{ width: 72 }} />
        ) : (
          <SideButton
            icon="edit"
            label="写真なし"
            hint="名前か種類を入れて残します"
            onPress={onNoPhoto}
          />
        )}
      </Animated.View>
    </View>
  )
}

/* ------------------------------------------------------------------ spread */

/** Columns of prints on the camera's page. */
const pageColumns = 3

/**
 * HINAMI's camera across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * what is shown on the left page, what answers on the right. The 3:4 viewfinder fills the left
 * page (455×607pt at most); the right page is today's meal opened as a page (the day, the place)
 * where every shot is pasted as a square print, and the shutter is at its bottom right, under the
 * right thumb when the device is held like a book. The flight that ends in the strip's first
 * print on an iPhone ends here in the page's next place, so the page is seen filling as the shots
 * are taken, and the camera stays open for the next. Nothing lies on the fold. Always dark.
 * @returns Camera spread.
 */
export function CameraSpread(props: CameraScreenProps) {
  return (
    <DarkTheme>
      <CameraSpreadBody {...props} />
    </DarkTheme>
  )
}

/**
 * The camera spread drawn inside the dark theme.
 * @returns Spread with the flying shot over it.
 */
function CameraSpreadBody({
  vm,
  onClose,
  onShutter,
  onLibrary,
  onNoPhoto,
  onSettings,
}: CameraScreenProps) {
  const { colors, reduceMotion } = useTheme()
  const [flash, setFlash] = useState(false)
  const [zoom, setZoom] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
  const [shots, setShots] = useState<readonly ThumbVM[]>([])
  const [flight, setFlight] = useState<
    { readonly from: WindowBox; readonly to: WindowBox } | undefined
  >()
  const root = useRef<HostInstance>(null)
  const finder = useRef<HostInstance>(null)
  const slot = useRef<HostInstance>(null)
  const blink = useRef(new Animated.Value(0)).current
  const travel = useRef(new Animated.Value(0)).current
  const prints = [...(vm.page?.prints ?? []), ...shots]

  /** Pastes the shot on the page and lets the camera take the next. */
  function land() {
    setShots((list) => [
      ...list,
      { itemId: `shot-${list.length + 1}`, photo: vm.preview },
    ])
    setFlight(undefined)
    setBusy(false)
    onShutter?.()
  }

  const shoot = () => {
    if (busy || vm.permission === 'denied') return
    setBusy(true)
    Animated.sequence([
      Animated.timing(blink, {
        toValue: 1,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(blink, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start()
    if (reduceMotion) {
      land()
      return
    }
    Promise.all([
      measureInWindow(root.current),
      measureInWindow(finder.current),
      measureInWindow(slot.current),
    ]).then(([r, f, t]) => {
      if (!r || !f || !t) {
        land()
        return
      }
      const at = (b: WindowBox): WindowBox => ({
        x: b.x - r.x,
        y: b.y - r.y,
        width: b.width,
        height: b.height,
      })
      travel.setValue(0)
      setFlight({ from: at(f), to: at(t) })
      Animated.timing(travel, {
        toValue: 1,
        duration: 520,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start(land)
    })
  }

  return (
    <View
      ref={root}
      collapsable={false}
      // The fold between the pages is the same dark paper, never a black gap.
      style={{ flex: 1, backgroundColor: colors.paper }}
    >
      <Spread
        left={
          <FinderPage
            vm={vm}
            finderRef={finder}
            zoom={zoom}
            onZoom={setZoom}
            flash={flash}
            onFlash={() => setFlash((f) => !f)}
            blink={blink}
            onSettings={onSettings}
          />
        }
        right={
          <ShotsPage
            vm={vm}
            prints={prints}
            slotRef={slot}
            onClose={onClose}
            onLibrary={onLibrary}
            onNoPhoto={onNoPhoto}
            onShoot={shoot}
          />
        }
      />
      {flight ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            overflow: 'hidden',
            left: travel.interpolate({
              inputRange: [0, 1],
              outputRange: [flight.from.x, flight.to.x],
            }),
            top: travel.interpolate({
              inputRange: [0, 1],
              outputRange: [flight.from.y, flight.to.y],
            }),
            width: travel.interpolate({
              inputRange: [0, 1],
              outputRange: [flight.from.width, flight.to.width],
            }),
            // Trimmed to a square on the way, cut and never squeezed (as on an iPhone).
            height: travel.interpolate({
              inputRange: [0, 0.7, 1],
              outputRange: [
                flight.from.height,
                flight.from.width,
                flight.to.height,
              ],
            }),
          }}
        >
          <Image
            source={photoUri(vm.preview, flight.from.width, flight.from.height)}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            accessible={false}
          />
        </Animated.View>
      ) : null}
    </View>
  )
}

/**
 * The left page of the camera spread: the 3:4 viewfinder across the page's width, in the middle
 * of its height, with the album corners, the flash at its top left and 1× · 2× at its foot (or,
 * for a name photo, the frame drawn in and its hint).
 * @returns Page.
 */
function FinderPage({
  vm,
  finderRef,
  zoom,
  onZoom,
  flash,
  onFlash,
  blink,
  onSettings,
}: {
  readonly vm: CameraVM
  readonly finderRef: RefObject<HostInstance | null>
  readonly zoom: 1 | 2
  readonly onZoom: (z: 1 | 2) => void
  readonly flash: boolean
  readonly onFlash: () => void
  readonly blink: Animated.Value
  readonly onSettings?: () => void
}) {
  const { colors, reduceMotion } = useTheme()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const zoomV = useRef(new Animated.Value(zoom)).current
  useEffect(() => {
    Animated.timing(zoomV, {
      toValue: zoom,
      duration: reduceMotion ? 0 : quietMotion.slideMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [zoom, reduceMotion, zoomV])
  const room = frame.height - insets.top - insets.bottom
  // The finder spans the page's width; only a page too short for it would narrow it.
  const vfH = Math.min(frame.width / photoRatio.photoCapture, room)
  const vfW = vfH * photoRatio.photoCapture
  const top = insets.top + (room - vfH) / 2
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        ref={finderRef}
        collapsable={false}
        style={{
          position: 'absolute',
          top,
          left: (frame.width - vfW) / 2,
          width: vfW,
          height: vfH,
          overflow: 'hidden',
          backgroundColor: colors.surface,
        }}
      >
        {vm.permission === 'denied' ? (
          <CameraDenied onSettings={onSettings} />
        ) : (
          <>
            <Animated.View
              style={{
                position: 'absolute',
                inset: 0,
                transform: [{ scale: zoomV }],
              }}
            >
              <Image
                source={photoUri(vm.preview, vfW, vfH)}
                style={{ width: vfW, height: vfH }}
                contentFit="cover"
                transition={160}
                accessible
                accessibilityLabel="カメラのプレビュー"
              />
            </Animated.View>
            {vm.mode === 'namePhoto' ? (
              <AlbumCorners
                width={vfW}
                height={vfH}
                insetX={vfW * 0.16}
                insetY={vfH * 0.24}
                arm={26}
                dim
              />
            ) : (
              <AlbumCorners width={vfW} height={vfH} />
            )}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: colors.ink,
                opacity: blink.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.55],
                }),
              }}
            />
            {vm.mode === 'item' ? (
              <View style={{ position: 'absolute', top: 16, left: 16 }}>
                <FlashButton on={flash} onToggle={onFlash} />
              </View>
            ) : null}
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 16,
                alignItems: 'center',
              }}
            >
              {vm.mode === 'namePhoto' ? (
                <Glass
                  style={{
                    borderRadius: 18,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                  }}
                >
                  <Text
                    variant="footnote"
                    align="center"
                    maxFontSizeMultiplier={1.3}
                  >
                    ラベル・札・包装を枠に入れてください
                  </Text>
                </Glass>
              ) : (
                <ZoomPill zoom={zoom} onZoom={onZoom} />
              )}
            </View>
          </>
        )}
      </View>
    </View>
  )
}

/**
 * The right page of the camera spread: the meal the shots join, opened as a page (the day, the
 * place, the prints pasted so far and the place where the next one lands), × at its top right,
 * and the shutter at its bottom right with 写真から and 写真なし before it.
 * @returns Page.
 */
function ShotsPage({
  vm,
  prints,
  slotRef,
  onClose,
  onLibrary,
  onNoPhoto,
  onShoot,
}: {
  readonly vm: CameraVM
  readonly prints: readonly ThumbVM[]
  readonly slotRef: RefObject<HostInstance | null>
  readonly onClose?: () => void
  readonly onLibrary?: () => void
  readonly onNoPhoto?: () => void
  readonly onShoot: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const page = vm.page
  const edge = bottomEdge(insets.bottom)
  const width = frame.width - screenMargin * 2
  const gap = s('space2')
  const size = Math.floor((width - gap * (pageColumns - 1)) / pageColumns)
  const named = vm.mode === 'namePhoto'
  const title = page?.title ?? page?.label ?? vm.join.label
  const note = named
    ? 'ラベルや札、包装を撮ると、名前の候補が出ます。品は1つのままです。'
    : page?.title
      ? [page.label, page.note].filter(Boolean).join(' · ')
      : '撮ると、ここから新しい食事になります。'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={onClose} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + s('space4'),
          paddingHorizontal: screenMargin,
          paddingBottom: edge + shutterSize + shutterRoom * 2,
          gap: s('space5'),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: s('space3'),
          }}
        >
          <View style={{ flex: 1, gap: s('space1') }}>
            <Text variant="caption" color="inkSecondary">
              {named ? page?.label : page?.day}
            </Text>
            <Text variant="title" accessibilityRole="header" numberOfLines={2}>
              {title}
            </Text>
            <Text variant="footnote" color="inkSecondary">
              {note}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {prints.map((t) => (
            <ItemThumb key={t.itemId} t={t} size={size} />
          ))}
          <View
            ref={slotRef}
            collapsable={false}
            accessible
            accessibilityLabel={
              named ? '名前を読む写真が入る場所' : '次の写真が貼られる場所'
            }
          >
            <PhotoCorners size={size}>
              <Icon
                name={named ? 'labelScan' : 'camera'}
                size={20}
                color="inkSecondary"
              />
            </PhotoCorners>
          </View>
        </View>
      </ScrollView>
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: edge,
          paddingHorizontal: screenMargin,
          paddingTop: shutterRoom,
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space2'),
          backgroundColor: colors.paper,
          boxShadow: `0 -16px 16px ${colors.paper}`,
        }}
      >
        {vm.locked ? null : (
          <SideButton
            icon="photos"
            label="写真から"
            hint="端末の写真から選んで残します"
            onPress={onLibrary}
          />
        )}
        {vm.locked || named ? null : (
          <SideButton
            icon="edit"
            label="写真なし"
            hint="名前か種類を入れて残します"
            onPress={onNoPhoto}
          />
        )}
        <View style={{ flex: 1 }} />
        <Shutter
          label={named ? '名前を読む写真を撮る' : '撮って残す'}
          onPress={onShoot}
          disabled={vm.permission === 'denied'}
        />
      </View>
    </View>
  )
}
