import { quietMotion, screenMargin } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { Image } from 'expo-image'
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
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
import { photoUri } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import { bottomEdge, HeadingGroup } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { DateStamp } from '../../components/Stamp'
import { measureInWindow, type WindowBox } from '../../components/stripAnchor'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import {
  cameraBarHeight,
  cornerInset,
  shutterRoom,
  shutterSize,
  useFinderBox,
  usePageFinder,
} from './finder'
import { PreviewPhotoPage, PreviewPlace } from './PreviewScreen'
import { DarkTheme, JoinPill } from './parts'
import type { CameraVM, PreviewVM } from './types'

/** Props of CameraScreen. */
export interface CameraScreenProps {
  readonly vm: CameraVM
  readonly onClose?: () => void
  /** Called once the shot is taken (the frame has blinked): the preview takes over. */
  readonly onShutter?: () => void
  /** The photo thrown away by 撮り直す was pressed: its preview comes back. */
  readonly onDiscarded?: () => void
  readonly onSettings?: () => void
}

/** Width of the slots at each side of the shutter. */
const sideSlot = 72

/** Length of each arm of the finder's corner marks. */
const cornerArm = 22

/**
 * The four corner marks of the viewfinder, like the paper corners that hold a print in an album.
 * They ease in when the camera opens.
 * @returns Marks over the viewfinder.
 */
function AlbumCorners({
  width,
  height,
  insetTop = cornerInset,
}: {
  readonly width: number
  readonly height: number
  /** The top marks, when the bar lies on the finder (a short screen): below the bar. */
  readonly insetTop?: number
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
  const i = cornerInset
  const t = insetTop
  const r = width - cornerInset
  const b = height - cornerInset
  const arm = cornerArm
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
          にカメラを許可すると、ここで撮れます。写真の選択と写真なしで記録は、帯の
          ＋ からできます。
        </Text>
      </HeadingGroup>
      <View style={{ marginTop: 6, alignSelf: 'stretch' }}>
        <PrimaryButton label="設定を開く" onPress={onSettings} />
      </View>
    </ScrollView>
  )
}

/**
 * The photo thrown away by 撮り直す, small at the left of the shutter (where the OS camera keeps
 * its last photo) until the next shot or the camera closes. Pressing it brings its preview back,
 * so a press of × by mistake is undone without a question in between.
 * @returns Thumbnail.
 */
function DiscardedShot({
  photo,
  onPress,
}: {
  readonly photo: Photo
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="撮り直す前の写真"
      accessibilityHint="プレビューに戻ります"
    >
      <View
        style={{
          width: 42,
          height: 56,
          borderRadius: 6,
          overflow: 'hidden',
          borderWidth: 1.5,
          borderColor: colors.ink,
        }}
      >
        <Image
          source={photoUri(photo, 42, 56)}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          accessible={false}
        />
      </View>
    </PressableScale>
  )
}

/**
 * HINAMI's camera. Always dark. A 3:4 viewfinder (the ratio it captures), which meal the shot
 * joins on top, and the shutter: the camera only shoots (写真を選択 and 写真なしで記録 are chosen
 * from the strip's ＋ before it opens). The shutter blinks the frame softly and the preview takes
 * over with the photo where it was (PreviewScreen); 保存 there makes the record. After 撮り直す,
 * the photo thrown away waits small at the left of the shutter.
 * Production: expo-camera (CameraView, 4:3 picture size, zoom).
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
  onDiscarded,
  onSettings,
}: CameraScreenProps) {
  const { colors, reduceMotion } = useTheme()
  const insets = useSafeAreaInsets()
  const box = useFinderBox()
  const [flash, setFlash] = useState(false)
  const [zoom, setZoom] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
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
  const edge = bottomEdge(insets.bottom)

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
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setBusy(false)
      onShutter?.()
    })
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        style={{
          position: 'absolute',
          top: insets.top,
          left: 0,
          right: 0,
          height: cameraBarHeight,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          zIndex: 5,
        }}
      >
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          {vm.keptStamp ? (
            <Glass style={{ borderRadius: 24, minHeight: 44 }}>
              <View
                accessible
                accessibilityLabel="保存しました。ロックを解除すると、日々で見られます"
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
                    保存しました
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
            <JoinPill join={vm.join} icon={vm.locked ? 'lock' : undefined} />
          )}
        </View>
        <FlashButton on={flash} onToggle={() => setFlash((f) => !f)} />
      </View>

      <View
        style={{
          position: 'absolute',
          top: box.top,
          left: 0,
          width: box.width,
          height: box.height,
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
                source={photoUri(vm.preview, box.width, box.height)}
                style={{ width: box.width, height: box.height }}
                contentFit="cover"
                transition={160}
                accessible
                accessibilityLabel="カメラのプレビュー"
              />
            </Animated.View>
            <AlbumCorners
              width={box.width}
              height={box.height}
              insetTop={box.cornerTop}
            />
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
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 14,
                alignItems: 'center',
              }}
            >
              <ZoomPill zoom={zoom} onZoom={setZoom} />
            </View>
          </>
        )}
      </View>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: box.top + box.height,
          bottom: edge,
          paddingHorizontal: 28,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ width: sideSlot, alignItems: 'flex-start' }}>
          {vm.discarded ? (
            <DiscardedShot photo={vm.discarded} onPress={onDiscarded} />
          ) : null}
        </View>
        <Shutter
          label="写真を撮る"
          onPress={shoot}
          disabled={vm.permission === 'denied'}
        />
        <View style={{ width: sideSlot }} />
      </View>
    </View>
  )
}

/* ------------------------------------------------------------------ spread */

/** Columns of prints on the camera's page. */
const pageColumns = 3

/** Props of CameraSpread: the camera's, and the preview's once a shot is taken. */
export interface CameraSpreadProps extends CameraScreenProps {
  /** The shot being checked: the left page shows it and the right page answers. */
  readonly preview?: PreviewVM
  readonly onRetake?: () => void
  readonly onDownload?: () => void
  readonly onPlace?: () => void
  /** 保存: called once the photo is pasted on the right page. The camera stays open. */
  readonly onSave?: () => void
  /** The preview's 「…」 menu open from the start (the gallery shows it open). */
  readonly menuOpen?: boolean
}

/**
 * HINAMI's camera across a spread (iPhone Duo, open like a book; direction.md "全面を覆う画面"):
 * what is shown on the left page, what answers on the right. The 3:4 viewfinder fills the left
 * page (455×607pt at most); the right page is today's meal opened as a page (the day, the place)
 * with the shutter at its bottom right, under the right thumb when the device is held like a
 * book. After the shutter the left page holds the photo with × and 「…」 above it, and the
 * shutter's place on the right page takes the small line, the place line and 保存. 保存 pastes
 * the photo on the page as a square print (the flight that ends in the strip's first print on an
 * iPhone ends here), and the camera is back for the next: the page is seen filling as the records
 * are made. Nothing lies on the fold. Always dark.
 * @returns Camera spread.
 */
export function CameraSpread(props: CameraSpreadProps) {
  return (
    <DarkTheme>
      <CameraSpreadBody {...props} />
    </DarkTheme>
  )
}

/**
 * The camera spread drawn inside the dark theme.
 * @returns Spread with the flying photo over it.
 */
function CameraSpreadBody({
  vm,
  onClose,
  onShutter,
  onDiscarded,
  onSettings,
  preview,
  onRetake,
  onDownload,
  onPlace,
  onSave,
  menuOpen,
}: CameraSpreadProps) {
  const { colors, reduceMotion } = useTheme()
  const [flash, setFlash] = useState(false)
  const [zoom, setZoom] = useState<1 | 2>(1)
  const [busy, setBusy] = useState(false)
  const [flight, setFlight] = useState<
    { readonly from: WindowBox; readonly to: WindowBox } | undefined
  >()
  const root = useRef<HostInstance>(null)
  const finder = useRef<HostInstance>(null)
  const photo = useRef<HostInstance>(null)
  const slot = useRef<HostInstance>(null)
  const blink = useRef(new Animated.Value(0)).current
  const travel = useRef(new Animated.Value(0)).current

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
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setBusy(false)
      onShutter?.()
    })
  }

  /** Pastes the photo on the page; the camera comes back for the next. */
  function land() {
    setFlight(undefined)
    setBusy(false)
    onSave?.()
  }

  const save = () => {
    if (busy || !preview) return
    setBusy(true)
    if (reduceMotion) {
      land()
      return
    }
    Promise.all([
      measureInWindow(root.current),
      measureInWindow(photo.current),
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
          preview ? (
            <PreviewPhotoPage
              vm={preview}
              photoRef={photo}
              hidden={flight !== undefined}
              onRetake={onRetake}
              onDownload={onDownload}
              menuOpen={menuOpen}
            />
          ) : (
            <FinderPage
              vm={vm}
              finderRef={finder}
              zoom={zoom}
              onZoom={setZoom}
              flash={flash}
              onFlash={() => setFlash((f) => !f)}
              blink={blink}
              onClose={onClose}
              onSettings={onSettings}
            />
          )
        }
        right={
          <ShotsPage
            vm={vm}
            slotRef={slot}
            foot={
              preview ? (
                <View style={{ gap: 20 }}>
                  <PreviewPlace vm={preview} onPlace={onPlace} />
                  <PrimaryButton label="保存" onPress={save} />
                </View>
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  {vm.discarded ? (
                    <DiscardedShot photo={vm.discarded} onPress={onDiscarded} />
                  ) : null}
                  <View style={{ flex: 1 }} />
                  <Shutter
                    label="写真を撮る"
                    onPress={shoot}
                    disabled={vm.permission === 'denied'}
                  />
                </View>
              )
            }
          />
        }
      />
      {flight && preview ? (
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
            source={photoUri(
              preview.photo,
              flight.from.width,
              flight.from.height,
            )}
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
 * of its height, with the album corners, × at its top left (where the preview's × comes after the
 * shutter), the flash at its top right and 1× · 2× at its foot.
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
  onClose,
  onSettings,
}: {
  readonly vm: CameraVM
  readonly onClose?: () => void
  readonly finderRef: RefObject<HostInstance | null>
  readonly zoom: 1 | 2
  readonly onZoom: (z: 1 | 2) => void
  readonly flash: boolean
  readonly onFlash: () => void
  readonly blink: Animated.Value
  readonly onSettings?: () => void
}) {
  const { colors, reduceMotion } = useTheme()
  const zoomV = useRef(new Animated.Value(zoom)).current
  const box = usePageFinder()
  useEffect(() => {
    Animated.timing(zoomV, {
      toValue: zoom,
      duration: reduceMotion ? 0 : quietMotion.slideMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [zoom, reduceMotion, zoomV])
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        ref={finderRef}
        collapsable={false}
        style={{
          position: 'absolute',
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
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
                source={photoUri(vm.preview, box.width, box.height)}
                style={{ width: box.width, height: box.height }}
                contentFit="cover"
                transition={160}
                accessible
                accessibilityLabel="カメラのプレビュー"
              />
            </Animated.View>
            <AlbumCorners width={box.width} height={box.height} />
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
            <View style={{ position: 'absolute', top: 16, right: 16 }}>
              <FlashButton on={flash} onToggle={onFlash} />
            </View>
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 16,
                alignItems: 'center',
              }}
            >
              <ZoomPill zoom={zoom} onZoom={onZoom} />
            </View>
          </>
        )}
        <View style={{ position: 'absolute', top: 16, left: 16, zIndex: 5 }}>
          <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
        </View>
      </View>
    </View>
  )
}

/**
 * The right page of the camera spread: the meal the records join, opened as a page (the day, the
 * place, the prints pasted so far and the place where the next one lands), and at its foot what
 * the moment asks: the shutter, or the place and 保存 after a shot. × is on the left page, as on
 * an iPhone.
 * @returns Page.
 */
function ShotsPage({
  vm,
  slotRef,
  foot,
}: {
  readonly vm: CameraVM
  readonly slotRef: RefObject<HostInstance | null>
  readonly foot: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const [footHeight, setFootHeight] = useState(shutterSize + shutterRoom)
  const page = vm.page
  const edge = bottomEdge(insets.bottom)
  const width = frame.width - screenMargin * 2
  const gap = s('space2')
  const size = Math.floor((width - gap * (pageColumns - 1)) / pageColumns)
  const title = page?.title ?? page?.label ?? vm.join.label
  const note = page?.title
    ? [page.label, page.note].filter(Boolean).join(' · ')
    : '保存すると、ここから新しい食事になります。'
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + s('space4'),
          paddingHorizontal: screenMargin,
          paddingBottom: edge + footHeight + shutterRoom,
          gap: s('space5'),
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: s('space1') }}>
          <Text variant="caption" color="inkSecondary">
            {page?.day}
          </Text>
          <Text variant="title" accessibilityRole="header" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {(page?.prints ?? []).map((t) => (
            <ItemThumb key={t.itemId} t={t} size={size} />
          ))}
          <View
            ref={slotRef}
            collapsable={false}
            accessible
            accessibilityLabel="次の写真が貼られる場所"
          >
            <PhotoCorners size={size}>
              <Icon name="camera" size={20} color="inkSecondary" />
            </PhotoCorners>
          </View>
        </View>
      </ScrollView>
      <View
        onLayout={(e) => setFootHeight(Math.round(e.nativeEvent.layout.height))}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: edge,
          paddingHorizontal: screenMargin,
          paddingTop: shutterRoom,
          backgroundColor: colors.paper,
          boxShadow: `0 -16px 16px ${colors.paper}`,
        }}
      >
        {foot}
      </View>
    </View>
  )
}
