import { screenMargin } from '@hinami/design'
import { Image } from 'expo-image'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  type HostInstance,
  PanResponder,
  Pressable,
  View,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton, PrimaryButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { MenuPanel } from '../../components/Menu'
import { type SideBand, useSideBand } from '../../components/PhoneFrame'
import { photoUri } from '../../components/Photo'
import { bottomEdge } from '../../components/Screen'
import { Spread } from '../../components/Spread'
import { stripPrintSize } from '../../components/StripPrints'
import {
  measureInWindow,
  measureStripPrint,
} from '../../components/stripAnchor'
import { stripFrame, stripHeight } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { cameraBarHeight, useFinderBox, usePageFinder } from './finder'
import { DarkTheme, JoinPill } from './parts'
import type { PreviewVM } from './types'

/** A short notice over the photo: カメラロールに保存しました, まだ保存していない写真です. */
export interface PreviewToastVM {
  readonly text: string
  /** 設定を開く, in gold at its right. */
  readonly action?: string
}

/** Props of PreviewScreen. */
export interface PreviewScreenProps {
  readonly vm: PreviewVM
  /** × (top left): 撮り直す, or 選び直す for a photo from the library. Swiping down does the same. */
  readonly onRetake?: () => void
  /** ダウンロード in 「…」: the photo goes to the photos app only, not into the record. */
  readonly onDownload?: () => void
  /** The place box: opens 場所の変更. */
  readonly onPlace?: () => void
  /** 保存: the record is made (once the photo has flown into the strip). */
  readonly onSave?: () => void
  readonly toast?: PreviewToastVM
  readonly onToastAction?: () => void
  /** Fly the photo into the strip on 保存 (off on the lock screen, where there is no strip). */
  readonly flyToStrip?: boolean
  /** The 「…」 menu open from the start (the gallery shows it open). */
  readonly menuOpen?: boolean
}

/**
 * How long nothing on the preview takes a press after it appears: someone who presses the
 * shutter again when it seems slow would land on the place line (recording.md 押し違い).
 */
const pressGuardMs = 300

/** How far the photo is pulled down before letting go takes it again (points). */
const retakeDistance = 100

/** Where the photo lands on 保存: the center of the strip's first print and its size. */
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
 * Measures where the photo should land: the strip's first print as it is on the screen now,
 * relative to the preview (the strip moves when the tab bar shrinks).
 * @param root - The preview's root view.
 * @returns The target, or undefined to use the fallback.
 */
async function measureTarget(
  root: HostInstance | null,
): Promise<FlightTarget | undefined> {
  const [print, box] = await Promise.all([
    measureStripPrint(),
    measureInWindow(root),
  ])
  if (!print || !box) return undefined
  return {
    x: print.x - box.x + print.width / 2,
    y: print.y - box.y + print.height / 2,
    size: print.width,
  }
}

/**
 * Whether the screen has been up long enough to take presses.
 * @returns False for the first moments.
 */
function usePressGuard(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), pressGuardMs)
    return () => clearTimeout(t)
  }, [])
  return ready
}

/**
 * The preview: after the shutter, and for one photo picked from the library. Like the stories
 * of Instagram, the photo is checked before it is posted: it stays where the viewfinder was, ×
 * (top left) takes it again, which meal it joins is between them as on the camera, 「…」 (top
 * right) holds ダウンロード, and the place rides on the photo's foot in a glass box, as the tab
 * bar floats over a page. The ink 保存 makes the record: the photo flies into
 * the strip's first print, trimmed on the way from 3:4 to a square, and the screen it was started
 * from comes back with 保存しました stamped. Always dark, as the camera it continues.
 * Production: pinch to zoom into the photo; the magic tap saves (as it takes the photo in the OS
 * camera); the camera control or a volume button pressed again saves.
 */
export function PreviewScreen(props: PreviewScreenProps) {
  return (
    <DarkTheme>
      <PreviewBody {...props} />
    </DarkTheme>
  )
}

/**
 * The preview drawn inside the dark theme.
 * @returns Preview.
 */
function PreviewBody({
  vm,
  onRetake,
  onDownload,
  onPlace,
  onSave,
  toast,
  onToastAction,
  flyToStrip = true,
  menuOpen,
}: PreviewScreenProps) {
  const { colors, reduceMotion } = useTheme()
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const band = useSideBand()
  const box = useFinderBox()
  const ready = usePressGuard()
  const [menu, setMenu] = useState(menuOpen ?? false)
  const [saving, setSaving] = useState(false)
  const root = useRef<HostInstance>(null)
  const shot = useRef(new Animated.Value(0)).current
  const pull = useRef(new Animated.Value(0)).current
  const dx = useRef(new Animated.Value(0)).current
  const dy = useRef(new Animated.Value(0)).current
  const shrink = useRef(new Animated.Value(0)).current
  const edge = bottomEdge(insets.bottom)
  const live = ready && !saving
  const fly = flyToStrip && !vm.locked
  const fallback = fallbackTarget(
    frame.width,
    frame.height,
    insets.bottom,
    band,
  )

  /** Points the flight at a target (offsets from the photo's center, and the end size). */
  function aimAt(t: FlightTarget) {
    dx.setValue(t.x - box.width / 2)
    dy.setValue(t.y - (box.top + box.height / 2))
    shrink.setValue(t.size / box.width - 1)
  }

  const save = () => {
    if (!live) return
    setSaving(true)
    setMenu(false)
    if (!fly) {
      onSave?.()
      return
    }
    aimAt(fallback)
    measureTarget(root.current)
      .then((t) => {
        if (t) aimAt(t)
      })
      .finally(() =>
        Animated.timing(shot, {
          toValue: 1,
          duration: reduceMotion ? 220 : 480,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }).start(() => onSave?.()),
      )
  }
  const retake = () => {
    if (live) onRetake?.()
  }
  // The swipe is made once; it reaches the latest retake (which reads live) through a ref.
  const retakeRef = useRef(retake)
  retakeRef.current = retake

  // Swiping the photo down takes it again, as × does.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => pull.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > retakeDistance || g.vy > 0.8) {
            pull.setValue(0)
            retakeRef.current()
            return
          }
          Animated.spring(pull, {
            toValue: 0,
            useNativeDriver: true,
            stiffness: 300,
            damping: 30,
          }).start()
        },
      }),
    [pull],
  )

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
  // On the way, the 3:4 photo is trimmed to a square (the print the strip holds): the frame's
  // height shrinks while its content is scaled back, so the picture is cut, never squeezed.
  const square = box.width / box.height
  const cropY = shot.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, square, square],
  })
  const uncropY = Animated.divide(1, cropY)
  const flyTransform =
    fly && !reduceMotion
      ? [
          { translateX: Animated.multiply(shot, dx) },
          { translateY: Animated.multiply(shot, dy) },
          { scale: Animated.add(1, Animated.multiply(shot, shrink)) },
          { scaleY: cropY },
        ]
      : []
  // With Reduce Motion the photo does not travel: it fades where it was.
  const shotOpacity =
    fly && reduceMotion
      ? shot.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })
      : 1
  const more = vm.source === 'camera' && !vm.locked

  return (
    <View ref={root} collapsable={false} style={{ flex: 1 }} onMagicTap={save}>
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
        {...swipe.panHandlers}
        style={{
          position: 'absolute',
          top: box.top,
          left: 0,
          width: box.width,
          height: box.height,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          opacity: shotOpacity,
          transform: [{ translateY: pull }, ...flyTransform],
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            inset: 0,
            transform: fly && !reduceMotion ? [{ scaleY: uncropY }] : [],
          }}
        >
          <Image
            source={photoUri(vm.photo, box.width, box.height)}
            style={{ width: box.width, height: box.height }}
            contentFit="cover"
            accessible
            accessibilityLabel="撮った写真"
          />
        </Animated.View>
      </Animated.View>

      <Animated.View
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
          opacity: chrome,
          zIndex: 5,
        }}
      >
        <GlassIconButton
          icon="close"
          label={vm.source === 'library' ? '選び直す' : '撮り直す'}
          onPress={retake}
        />
        {/* Which meal it joins, where the camera says it (the same capsule). */}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <JoinPill join={vm.join} icon={vm.locked ? 'lock' : undefined} />
        </View>
        {more ? (
          <View>
            <GlassIconButton
              icon="more"
              label="その他"
              onPress={() => {
                if (live) setMenu((m) => !m)
              }}
            />
            {menu ? (
              <MenuPanel
                items={[
                  {
                    label: 'ダウンロード',
                    icon: 'download',
                    hint: 'カメラロールに保存します。記録にはなりません',
                    onPress: () => onDownload?.(),
                  },
                ]}
                onDone={() => setMenu(false)}
                style={{ top: 44 + 8, right: 0 }}
              />
            ) : null}
          </View>
        ) : (
          // Keeps the capsule in the middle when there is no 「…」 (a photo from the library).
          <View style={{ width: 44 }} />
        )}
      </Animated.View>

      {toast ? (
        <PreviewToast
          toast={toast}
          onAction={onToastAction}
          top={insets.top + cameraBarHeight + 12}
        />
      ) : null}

      <Animated.View
        style={{
          position: 'absolute',
          left: placeBoxInset,
          right: placeBoxInset,
          bottom: frame.height - (box.top + box.height) + placeBoxInset,
          opacity: chrome,
          // The box rides on the photo: it goes down with it when the photo is pulled to retake.
          transform: [{ translateY: pull }],
          zIndex: 4,
        }}
      >
        <PreviewPlaceBox
          vm={vm}
          onPlace={() => {
            if (live) onPlace?.()
          }}
        />
      </Animated.View>

      <Animated.View
        style={{
          position: 'absolute',
          left: screenMargin,
          right: screenMargin,
          bottom: edge,
          opacity: chrome,
        }}
      >
        <PrimaryButton label="保存" onPress={save} />
      </Animated.View>
    </View>
  )
}

/**
 * The small notice over the photo, on glass (a toast): what happened, and the way on when there is
 * one (設定を開く).
 * @returns Notice.
 */
function PreviewToast({
  toast,
  onAction,
  top,
}: {
  readonly toast: PreviewToastVM
  readonly onAction?: () => void
  readonly top: number
}) {
  const s = useSpace()
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top,
        left: screenMargin,
        right: screenMargin,
        alignItems: 'center',
        zIndex: 6,
      }}
    >
      <Glass style={{ borderRadius: 22 }}>
        <View
          accessibilityLiveRegion="polite"
          style={{
            minHeight: 44,
            paddingHorizontal: s('space4'),
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <Text variant="footnote">{toast.text}</Text>
          {toast.action ? (
            <Pressable
              onPress={onAction}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text
                variant="footnote"
                color="gold"
                style={{ fontWeight: '600' }}
              >
                {toast.action}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Glass>
    </View>
  )
}

/** How far the place box stays in from the photo's sides and foot. */
const placeBoxInset = 12

/**
 * The place, on glass over the photo's foot as the tab bar floats over a page: the shop, 家, a
 * remembered place or the area in the shop's ink, the gold 場所を変更 while no shop is decided,
 * and under it what the value is (店ではない) or the home hint. The whole box is one button, read
 * as 那須、場所を変更 (or 喫茶 ゆげ with the hint 場所を変更します), and opens 場所の変更. Shops
 * recorded before are chosen there, at the top of its list.
 * @returns Box.
 */
export function PreviewPlaceBox({
  vm,
  onPlace,
}: {
  readonly vm: PreviewVM
  readonly onPlace?: () => void
}) {
  const s = useSpace()
  const p = vm.place
  const label = [p.name, p.action].filter(Boolean).join('、')
  const under = [p.note, p.hint].filter(Boolean)
  return (
    <Glass interactive style={{ borderRadius: 24 }}>
      <Pressable
        onPress={onPlace}
        disabled={vm.locked}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={p.action ? undefined : '場所を変更します'}
        style={({ pressed }) => ({
          minHeight: 52,
          paddingVertical: s('space2'),
          paddingLeft: s('space4'),
          paddingRight: s('space4'),
          justifyContent: 'center',
          gap: 2,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <Text
            variant="heading"
            color={p.none ? 'inkPlaceholder' : 'ink'}
            numberOfLines={2}
            style={{ flex: 1 }}
          >
            {p.name}
          </Text>
          {p.action ? (
            <Text variant="subhead" color="gold" style={{ fontWeight: '500' }}>
              {p.action}
            </Text>
          ) : vm.locked ? null : (
            <Icon name="forward" size={16} color="inkSecondary" />
          )}
        </View>
        {under.map((t) => (
          <Text key={t} variant="caption" color="inkSecondary">
            {t}
          </Text>
        ))}
      </Pressable>
    </Glass>
  )
}

/* ------------------------------------------------------------------ spread */

/** Props of the preview's pages on a spread. */
export interface PreviewPagesProps {
  readonly vm: PreviewVM
  readonly onRetake?: () => void
  readonly onDownload?: () => void
  readonly onPlace?: () => void
  readonly onSave?: () => void
  readonly menuOpen?: boolean
}

/**
 * The left page of the preview on a spread (iPhone Duo, open like a book): the photo where the
 * viewfinder was, with × and 「…」 above it and the place box on its foot, as on an iPhone. Which
 * meal it joins is the right page's heading, as on the camera's spread; 保存 is at the right
 * page's foot.
 * @returns Page.
 */
export function PreviewPhotoPage({
  vm,
  photoRef,
  hidden,
  onRetake,
  onDownload,
  onPlace,
  menuOpen,
}: PreviewPagesProps & {
  readonly photoRef?: RefObject<HostInstance | null>
  /** The photo is on its way to the right page (a copy of it flies over the spread). */
  readonly hidden?: boolean
}) {
  const { colors } = useTheme()
  const [menu, setMenu] = useState(menuOpen ?? false)
  const box = usePageFinder()
  const more = vm.source === 'camera' && !vm.locked
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View
        ref={photoRef}
        collapsable={false}
        style={{
          position: 'absolute',
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
          overflow: 'hidden',
          backgroundColor: colors.surface,
          opacity: hidden ? 0 : 1,
        }}
      >
        <Image
          source={photoUri(vm.photo, box.width, box.height)}
          style={{ width: box.width, height: box.height }}
          contentFit="cover"
          accessible
          accessibilityLabel="撮った写真"
        />
        <View
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            right: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            zIndex: 5,
          }}
        >
          <GlassIconButton
            icon="close"
            label={vm.source === 'library' ? '選び直す' : '撮り直す'}
            onPress={onRetake}
          />
          {more ? (
            <View>
              <GlassIconButton
                icon="more"
                label="その他"
                onPress={() => setMenu((m) => !m)}
              />
              {menu ? (
                <MenuPanel
                  items={[
                    {
                      label: 'ダウンロード',
                      icon: 'download',
                      hint: 'カメラロールに保存します。記録にはなりません',
                      onPress: () => onDownload?.(),
                    },
                  ]}
                  onDone={() => setMenu(false)}
                  style={{ top: 44 + 8, right: 0 }}
                />
              ) : null}
            </View>
          ) : null}
        </View>
        <View
          style={{
            position: 'absolute',
            left: placeBoxInset,
            right: placeBoxInset,
            bottom: placeBoxInset,
            zIndex: 4,
          }}
        >
          <PreviewPlaceBox vm={vm} onPlace={onPlace} />
        </View>
      </View>
    </View>
  )
}

/**
 * The right page of the preview on a spread, for a photo from the library (nothing is pasted on
 * a page yet): which meal it joins as the page's heading, and 保存 at the foot, under the right
 * thumb where the shutter was.
 * @returns Page.
 */
export function PreviewAnswerPage({ vm, onSave }: PreviewPagesProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const edge = bottomEdge(insets.bottom)
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.paper,
        paddingTop: insets.top + s('space8'),
        paddingBottom: edge,
        paddingHorizontal: screenMargin,
        justifyContent: 'space-between',
        gap: s('space5'),
      }}
    >
      <View style={{ gap: s('space1') }}>
        {vm.join.title ? (
          <Text variant="caption" color="inkSecondary">
            {vm.join.title}
          </Text>
        ) : null}
        <Text variant="title" accessibilityRole="header">
          {vm.join.label}
        </Text>
      </View>
      <PrimaryButton label="保存" onPress={onSave} />
    </View>
  )
}

/**
 * The preview across a spread, on its own (one photo picked from the library: nothing is pasted
 * on a page yet). After the shutter, the camera's spread shows these pages itself (CameraSpread).
 * @returns Spread.
 */
export function PreviewSpread(props: PreviewPagesProps) {
  return (
    <DarkTheme>
      <PreviewSpreadBody {...props} />
    </DarkTheme>
  )
}

/**
 * The preview's spread drawn inside the dark theme, so the fold between the pages is the same
 * dark paper.
 * @returns Spread.
 */
function PreviewSpreadBody(props: PreviewPagesProps) {
  const { colors } = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <Spread
        left={<PreviewPhotoPage {...props} />}
        right={<PreviewAnswerPage {...props} />}
      />
    </View>
  )
}
