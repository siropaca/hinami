import { quietMotion, radius, screenMargin } from '@hinami/design'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, PanResponder, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { GlassIconButton } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { TabWordmark } from '../../components/Logo'
import { PressableScale } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { useFold } from '../../components/PhoneFrame'
import { TabHeader } from '../../components/Screen'
import { useChromeBottomSpace } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { type DaysView, daysToolbar } from '../DaysScreen'
import { MapCredit, MapStandIn } from './MapStandIn'
import {
  centerOf,
  clusterPins,
  type PinCluster,
  panned,
  project,
} from './mapProjection'
import type { MapCamera, MapVM } from './types'

/** The closest the map zooms in (km across). */
const closestKm = 2.4

/** Size of a pin's print. */
const printSize = 42

/** Props of MapScreen. */
export interface MapScreenProps {
  readonly vm: MapVM
  /** What the map shows; the camera where the map opens when left out. */
  readonly camera?: MapCamera
  /** Called when the map is moved or zoomed (leave out for a still map). */
  readonly onCamera?: (c: MapCamera) => void
  /** Opens the sheet of one place (or of places that stay together at the closest zoom). */
  readonly onOpenPlaces?: (keys: readonly string[]) => void
  /** The pin whose sheet is open (or whose meals lie under the fold). */
  readonly selectedKey?: string
  /**
   * The chosen place's meals. On a screen with a fold across it (the iPhone Duo held upright)
   * the map stays above the fold and they are drawn under it, instead of the place's sheet.
   */
  readonly places?: ReactNode
  readonly onView?: (v: DaysView) => void
  readonly onSettings?: () => void
  /**
   * The map opened from a page (検索の結果): a back button and the page's words in a glass
   * capsule stand at the top instead of the wordmark and 日々's buttons.
   */
  readonly onBack?: () => void
  /** The words the map was opened for (what was searched), beside the back button. */
  readonly title?: string
}

/**
 * The place laid beside the map before one is chosen: the place eaten at last.
 * @param vm - The map.
 * @returns The place's key, or undefined when there are no places.
 */
export function latestPlaceKey(vm: MapVM): string | undefined {
  return [...vm.places].sort((a, b) => b.latestAt.localeCompare(a.latestAt))[0]
    ?.key
}

/**
 * 日々, the 地図 view: every meal's place as a pin with its newest print, on a quiet paper map.
 * It opens around the current location; near pins gather as the map zooms out, and a gathered
 * pin zooms in when tapped. Not filtered (history.md "マップ"). Opened from a search's results,
 * it shows only their places, under a back button (onBack). On the iPhone Duo held upright
 * the map fills the half above the fold, and the chosen place's meals the half under it, as the
 * calendar and its day (direction.md "広い画面").
 */
export function MapScreen({
  vm,
  camera,
  onCamera,
  onOpenPlaces,
  selectedKey,
  places,
  onView,
  onSettings,
  onBack,
  title,
}: MapScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const chromeSpace = useChromeBottomSpace()
  const frame = useSafeAreaFrame()
  const fold = useFold()
  const s = useSpace()
  const cam = camera ?? vm.openCamera
  const folded = fold?.axis === 'horizontal' ? fold : undefined
  const w = frame.width
  // Above the fold, the map ends at it; the strip and the tab bar are over the lower half.
  const h = folded ? folded.start : frame.height
  const pins = useMemo(
    () => clusterPins(vm.places, cam, w, h),
    [vm.places, cam, w, h],
  )
  const drag = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current
  const camRef = useRef(cam)
  camRef.current = cam
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) =>
          onCamera !== undefined && Math.hypot(g.dx, g.dy) > 6,
        onPanResponderMove: (_, g) => drag.setValue({ x: g.dx, y: g.dy }),
        onPanResponderRelease: (_, g) => {
          onCamera?.(panned(camRef.current, g.dx, g.dy, w))
          drag.setValue({ x: 0, y: 0 })
        },
        onPanResponderTerminate: () => drag.setValue({ x: 0, y: 0 }),
      }),
    [onCamera, drag, w],
  )
  const here = vm.current ? project(vm.current, cam, w, h) : undefined
  const open = (pin: PinCluster) => {
    if (pin.places.length === 1 || cam.kmWide <= closestKm * 1.05) {
      onOpenPlaces?.(pin.places.map((p) => p.key))
      return
    }
    onCamera?.({
      center: centerOf(pin.places),
      kmWide: Math.max(closestKm, cam.kmWide / 4),
    })
  }
  const zoomKey = cam.kmWide.toFixed(2)
  const map = (
    <View
      style={
        folded
          ? { height: h, overflow: 'hidden' }
          : { flex: 1, overflow: 'hidden' }
      }
      {...pan.panHandlers}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w,
          height: h,
          transform: drag.getTranslateTransform(),
        }}
      >
        <MapStandIn camera={cam} width={w} height={h} />
        {here ? <HereDot x={here.x} y={here.y} /> : null}
        <View key={zoomKey} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[...pins]
            .sort((a, b) => a.y - b.y)
            .map((pin, i) => (
              <Pin
                key={pin.key}
                pin={pin}
                index={i}
                selected={
                  selectedKey !== undefined &&
                  pin.places.some((p) => selectedKey.split(',').includes(p.key))
                }
                onPress={() => open(pin)}
              />
            ))}
        </View>
      </Animated.View>
    </View>
  )
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.paper, overflow: 'hidden' }}
    >
      {map}
      {folded ? (
        <View
          style={{
            position: 'absolute',
            top: folded.start + folded.width,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        >
          {places}
        </View>
      ) : null}
      {onBack ? (
        <NavBar onBack={onBack} title={title} />
      ) : (
        <TabHeader
          header={<TabWordmark />}
          toolbar={daysToolbar({ view: 'map', onView, onSettings })}
        />
      )}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top + navBarHeight,
          left: screenMargin,
          right: screenMargin,
        }}
      >
        <View
          pointerEvents="box-none"
          style={{
            alignItems: 'flex-end',
            gap: s('space2'),
            marginTop: s('space3'),
          }}
        >
          <GlassIconButton
            icon="location"
            label="現在地のまわりを見る"
            onPress={() => onCamera?.(vm.openCamera)}
          />
          {vm.places.length > 1 ? (
            <GlassIconButton
              icon="pin"
              label="すべてのピンを見る"
              onPress={() => onCamera?.(vm.allCamera)}
            />
          ) : null}
        </View>
      </View>
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: screenMargin,
          right: screenMargin,
          bottom: folded ? frame.height - h + s('space2') : chromeSpace - 8,
          gap: s('space2'),
        }}
      >
        <MapCredit />
        {vm.places.length === 0 ? (
          <SparseNote text="記録すると、食べた場所にピンが立ちます。家の記録は、自分の地図にだけ出ます。" />
        ) : null}
      </View>
    </View>
  )
}

/** The current location: an ink dot in a paper ring with a faint halo. */
function HereDot({ x, y }: { readonly x: number; readonly y: number }) {
  const { colors } = useTheme()
  return (
    <View
      pointerEvents="none"
      accessibilityLabel="現在地"
      style={{
        position: 'absolute',
        left: x - 14,
        top: y - 14,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: `${colors.ink}14`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 13,
          height: 13,
          borderRadius: 7,
          backgroundColor: colors.paper,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.ink,
          }}
        />
      </View>
    </View>
  )
}

/** Height of the bottom margin of a pin's mount, where the number of meals is written. */
const tallyH = 15

/**
 * A pin: the place's newest print in a paper mount, like a small instant print, with the number
 * of meals written in Cormorant on the mount's lower margin (never on the photo, never filled),
 * and an ink dot on the exact spot. Gathered places show a small pile of prints; places whose
 * shop is not decided write their number in pale ink (the spot is only roughly known). Pins drop
 * in one after another when the map opens or zooms (quiet motion). The chosen pin's mount turns
 * gold (a selected state).
 */
function Pin({
  pin,
  index,
  selected,
  onPress,
}: {
  readonly pin: PinCluster
  readonly index: number
  readonly selected: boolean
  readonly onPress: () => void
}) {
  const { colors, reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.enterMs,
      delay: Math.min(index, quietMotion.staggerMax) * quietMotion.staggerMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [v, index])
  const translateY = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : -14, 0],
  })
  const pile = pin.places.length > 1
  const lead = pin.places[0]
  const approx = pin.places.every((p) => p.kind === 'area')
  const home = !pile && lead?.kind === 'home'
  const pad = 3
  const frameW = printSize + pad * 2
  const frameH = frameW + tallyH
  const height = frameH + 3 + 6
  const label = pile
    ? `${lead?.title ?? ''} ほか${pin.places.length - 1}か所、${pin.count}回`
    : (lead?.a11yLabel ?? '')
  const outline = `${colors.ink}40`
  const ink = selected ? 'onGold' : approx ? 'inkSecondary' : 'ink'
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: pin.x - frameW / 2,
        top: pin.y - height + 3,
        width: frameW,
        alignItems: 'center',
        opacity: v,
        transform: [{ translateY }],
      }}
    >
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={
          pile ? '地図を拡大します' : 'その場所の食事を開きます'
        }
        style={{ alignItems: 'center' }}
      >
        <View style={{ width: frameW, height: frameH }}>
          {pile
            ? [5, -6].map((deg) => (
                <View
                  key={deg}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: frameW,
                    height: frameH,
                    borderRadius: radius.radiusPhoto,
                    backgroundColor: colors.paper,
                    borderWidth: 0.75,
                    borderColor: outline,
                    transform: [{ rotate: `${deg}deg` }],
                  }}
                />
              ))
            : null}
          <View
            style={{
              width: frameW,
              height: frameH,
              padding: pad,
              paddingBottom: 0,
              borderRadius: radius.radiusPhoto,
              backgroundColor: selected ? colors.gold : colors.paper,
              borderWidth: selected ? 0 : 0.75,
              borderColor: outline,
            }}
          >
            <ItemThumb
              t={pin.lead.thumb}
              size={printSize - (selected ? 0 : 1.5)}
            />
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
              }}
            >
              {home ? <Icon name="home" size={9} color={ink} /> : null}
              <Text
                variant="rank"
                color={ink}
                allowFontScaling={false}
                maxFontSizeMultiplier={1}
                style={{ fontSize: 14, lineHeight: tallyH }}
              >
                {String(pin.count)}
              </Text>
            </View>
          </View>
        </View>
        <View
          style={{
            marginTop: 3,
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: colors.ink,
            borderWidth: 1.5,
            borderColor: colors.paper,
          }}
        />
      </PressableScale>
    </Animated.View>
  )
}

/** A paper slip above the strip on a map with no pins yet: what will appear, and that home stays private. */
function SparseNote({ text }: { readonly text: string }) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      pointerEvents="none"
      style={{
        backgroundColor: colors.paper,
        borderRadius: radius.radiusSlip,
        borderWidth: 1,
        borderColor: colors.rule,
        paddingVertical: s('space3'),
        paddingHorizontal: s('space4'),
      }}
    >
      <Text variant="footnote" color="inkSecondary">
        {text}
      </Text>
    </View>
  )
}
