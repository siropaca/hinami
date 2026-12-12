import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, PanResponder, Platform, Pressable, View } from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { useTheme } from '../theme/theme'
import { devices, PageContext, useSideBand } from './PhoneFrame'
import { compactMaxWidth } from './widePage'

/** Corner radius of sheets (the OS decides it on iOS; the stand-in matches iOS 26). */
const sheetRadius = 34

/** The large detent: the sheet rises to just under the status bar. */
export const largeDetent = 1

/**
 * The detent of a sheet whose rows are fixed and few (a 「…」 menu, a choice, a confirmation): it
 * opens at the height of its contents, up to the large detent, and scrolls past that. A fixed
 * fraction (half the screen) hid the last rows on a short screen (the iPhone SE, a phone browser
 * with its bars) and with large text, and nothing showed that there were more (2026-12-12, the
 * maker: 品を足す was under the edge of the meal's 「…」). Lists that grow (品を選ぶ, これまでの記録)
 * keep their fractions.
 */
export const fitDetent = 'fit'

/** Where a sheet rests: a fraction of the screen, or the height of its contents. */
export type SheetDetent = number | typeof fitDetent

/**
 * Whether a sheet rises to just under the status bar.
 * @param detent - Where the sheet rests.
 * @returns True for the large detent.
 */
function isLarge(detent: SheetDetent): boolean {
  return detent !== fitDetent && detent >= largeDetent
}

/** How far below the safe area the large sheet's top stays on web (the OS leaves this gap). */
const largeSheetGap = 10

/**
 * Detents of a sheet that holds a text field (種類を選ぶ, 場所を選ぶ, スタンプを選ぶ): it opens
 * large at once. On the iPhone SE the keyboard covers about 40% of the screen, so a medium
 * sheet would leave its field and the rows under it behind the keyboard (小さな画面の決まり).
 */
export const fieldSheetDetents: readonly number[] = [largeDetent]

/**
 * Stack.Screen options for a sheet. iOS shows the OS form sheet (glass edge, grabber, detents);
 * web shows a transparent modal so SheetFrame can draw a stand-in over the screen behind.
 * @param detents - Heights the sheet can rest at, as fractions of the screen, or fitDetent.
 * @returns Options to pass to <Stack.Screen options={...} />.
 */
export function sheetOptions(
  detents: readonly number[] | typeof fitDetent = [0.62, 1],
) {
  if (Platform.OS === 'web') {
    return {
      presentation: 'transparentModal' as const,
      animation: 'fade' as const,
      contentStyle: { backgroundColor: 'transparent' },
    }
  }
  return {
    presentation: 'formSheet' as const,
    sheetAllowedDetents:
      detents === fitDetent ? ('fitToContents' as const) : [...detents],
    sheetGrabberVisible: true,
    sheetCornerRadius: sheetRadius,
  }
}

/** Props of SheetFrame. */
export interface SheetFrameProps {
  readonly children: ReactNode
  /** Height on web, as a fraction of the screen (the first detent), or fitDetent. */
  readonly detent?: SheetDetent
  /** Called when the dimmed area is tapped or the sheet is pulled down (web). */
  readonly onClose?: () => void
}

/**
 * The frame of a sheet's content. On iOS the OS draws the sheet, so this only fills it with paper.
 * On web it draws the stand-in: a dimmed screen behind, and the sheet rising from the bottom.
 */
export function SheetFrame({
  children,
  detent = 0.62,
  onClose,
}: SheetFrameProps) {
  const { colors } = useTheme()
  if (Platform.OS !== 'web') {
    // A sheet fitted to its contents takes their height, so its frame must not fill the sheet.
    return (
      <View
        style={{
          flex: detent === fitDetent ? undefined : 1,
          backgroundColor: colors.paper,
        }}
      >
        {children}
      </View>
    )
  }
  return (
    <WebSheet detent={detent} onClose={onClose}>
      {children}
    </WebSheet>
  )
}

/**
 * On a screen wider than any iPhone (the iPhone Duo, open), the OS does not raise a sheet from
 * the bottom edge: it floats in the middle at about an iPhone's size. The stand-in takes the
 * iPhone 17's width and its height at the detent, so the sheet's contents lay out as on the phone,
 * shrunk to fit the screen.
 */
const floatingSheet = {
  width: devices.standard.width,
  height: devices.standard.height,
}

/** Least room left around a floating sheet. */
const floatingSheetMargin = 16

/**
 * The web stand-in of the OS sheet: the screen behind dims while the sheet rises on a soft spring.
 * On a wide screen it floats in the middle instead (see floatingSheet).
 * @returns Sheet over a dimmed backdrop.
 */
function WebSheet({ children, detent = 0.62, onClose }: SheetFrameProps) {
  const frame = useSafeAreaFrame()
  if (frame.width > compactMaxWidth) {
    return (
      <FloatingSheet detent={detent} onClose={onClose}>
        {children}
      </FloatingSheet>
    )
  }
  return (
    <RisingSheet detent={detent} onClose={onClose}>
      {children}
    </RisingSheet>
  )
}

/**
 * The dimmed screen behind a sheet; pressing it closes the sheet. It reaches over the side band
 * too (iPhone Duo), so the bars there wait under it like the rest of the screen.
 * @returns Backdrop.
 */
function Backdrop({
  opacity,
  onClose,
}: {
  readonly opacity: Animated.Value
  readonly onClose?: () => void
}) {
  const { appearance } = useTheme()
  const frame = useSafeAreaFrame()
  const band = useSideBand()
  const overBand = band ? Math.max(0, band.left + band.width - frame.width) : 0
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: -overBand,
        bottom: 0,
        opacity,
      }}
    >
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="閉じる"
        style={{
          flex: 1,
          backgroundColor:
            appearance === 'light' ? 'rgba(22,19,15,0.28)' : 'rgba(0,0,0,0.5)',
        }}
      />
    </Animated.View>
  )
}

/**
 * Brings a sheet in on a soft spring (at once with Reduce Motion).
 * @returns 0 to 1.
 */
function useSheetIn(): Animated.Value {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(1)
      return
    }
    Animated.spring(v, {
      toValue: 1,
      useNativeDriver: true,
      stiffness: 260,
      damping: 30,
      mass: 1,
    }).start()
  }, [v, reduceMotion])
  return v
}

/** How far a sheet is pulled down before letting go closes it (points). */
const dismissDistance = 80

/** How fast a flick down closes a sheet (points per millisecond). */
const dismissVelocity = 0.8

/**
 * Height of the strip at a sheet's top that can be pulled: the grabber and the room around it,
 * above the sheet's first line.
 */
const pullStripHeight = 28

/**
 * Pulling a sheet down by its top strip, as the OS lets a sheet be swiped down: far enough or
 * fast enough closes it, otherwise it springs back. Sheets have no × (2026-12-10, the maker:
 * ボトムシートの × は無しで統一), so on web this and the dimmed area are how one is closed, as
 * a swipe and a tap outside are on iOS.
 * @param onClose - Closes the sheet.
 * @returns How far the sheet is pulled (points), and the strip's touch handlers.
 */
function useSheetPull(onClose?: () => void) {
  const y = useRef(new Animated.Value(0)).current
  const handlers = useMemo(() => {
    const back = () =>
      Animated.spring(y, {
        toValue: 0,
        useNativeDriver: true,
        stiffness: 300,
        damping: 30,
      }).start()
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (onClose && (g.dy > dismissDistance || g.vy > dismissVelocity)) {
          Animated.timing(y, {
            toValue: 1200,
            duration: 200,
            useNativeDriver: true,
          }).start(() => onClose())
        } else back()
      },
      onPanResponderTerminate: back,
    }).panHandlers
  }, [y, onClose])
  return { y, handlers }
}

/**
 * The strip at a sheet's top that pulls it down (useSheetPull). Draw it over the sheet's content.
 * @returns Strip.
 */
function PullStrip({
  handlers,
}: {
  readonly handlers: ReturnType<typeof useSheetPull>['handlers']
}) {
  return (
    <View
      {...handlers}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: pullStripHeight,
        zIndex: 1,
      }}
    />
  )
}

/**
 * The grabber at the top of a sheet.
 * @returns Grabber.
 */
function Grabber() {
  const { colors } = useTheme()
  return (
    <View style={{ alignItems: 'center', paddingTop: 6 }}>
      <View
        style={{
          width: 36,
          height: 5,
          borderRadius: 3,
          backgroundColor: colors.inkSecondary,
          opacity: 0.4,
        }}
      />
    </View>
  )
}

/**
 * A sheet floating in the middle of a wide screen, laid out as its own page of an iPhone's width.
 * @returns Sheet over a dimmed backdrop.
 */
function FloatingSheet({ children, detent = 0.62, onClose }: SheetFrameProps) {
  const { colors } = useTheme()
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const v = useSheetIn()
  const room =
    frame.height - insets.top - insets.bottom - floatingSheetMargin * 2
  const width = Math.min(
    floatingSheet.width,
    frame.width - floatingSheetMargin * 2,
  )
  const fit = detent === fitDetent
  const height = fit
    ? undefined
    : Math.round(
        Math.min(room, isLarge(detent) ? room : detent * floatingSheet.height),
      )
  // A fitted sheet learns its height once laid out; until then its page is the room it may take.
  const [fitted, setFitted] = useState(room)
  const pull = useSheetPull(onClose)
  const translateY = Animated.add(
    v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }),
    pull.y,
  )
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
    >
      <Backdrop opacity={v} onClose={onClose} />
      <Animated.View
        onLayout={
          fit ? (e) => setFitted(e.nativeEvent.layout.height) : undefined
        }
        style={{
          width,
          height,
          maxHeight: room,
          borderRadius: sheetRadius,
          backgroundColor: colors.paper,
          overflow: 'hidden',
          boxShadow: '0 12px 40px rgba(0,0,0,0.22)',
          opacity: v,
          transform: [{ translateY }],
        }}
      >
        <PageContext
          layout={{
            x: (frame.width - width) / 2,
            width,
            height: height ?? fitted,
            top: 0,
            bottom: 0,
          }}
        >
          <Grabber />
          <SheetBody fit={fit}>{children}</SheetBody>
          <PullStrip handlers={pull.handlers} />
        </PageContext>
      </Animated.View>
    </View>
  )
}

/**
 * A sheet rising from the bottom edge, as on an iPhone.
 * @returns Sheet over a dimmed backdrop.
 */
function RisingSheet({ children, detent = 0.62, onClose }: SheetFrameProps) {
  const { colors } = useTheme()
  const v = useSheetIn()
  const pull = useSheetPull(onClose)
  const translateY = Animated.add(
    v.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }),
    pull.y,
  )
  const insets = useSafeAreaInsets()
  // The large sheet stops under the status bar, as the OS's does; so does a fitted one at most.
  const large = isLarge(detent)
  const fit = detent === fitDetent
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        paddingTop: large || fit ? insets.top + largeSheetGap : 0,
      }}
    >
      <Backdrop opacity={v} onClose={onClose} />
      <Animated.View
        style={{
          height:
            large || detent === fitDetent
              ? undefined
              : `${Math.round(detent * 100)}%`,
          flex: large ? 1 : undefined,
          flexShrink: fit ? 1 : undefined,
          marginHorizontal: 6,
          marginBottom: 6,
          borderRadius: sheetRadius,
          backgroundColor: colors.paper,
          overflow: 'hidden',
          boxShadow: '0 -8px 32px rgba(0,0,0,0.18)',
          transform: [{ translateY }],
        }}
      >
        <Grabber />
        <SheetBody fit={fit}>{children}</SheetBody>
        <PullStrip handlers={pull.handlers} />
      </Animated.View>
    </View>
  )
}

/**
 * The room under a sheet's grabber. A sheet at a fraction fills it; a fitted sheet takes its
 * contents' height and shrinks (its rows scrolling) once that is more than the screen allows.
 * @returns Body.
 */
function SheetBody({
  fit,
  children,
}: {
  readonly fit: boolean
  readonly children: ReactNode
}) {
  return <View style={fit ? { flexShrink: 1 } : { flex: 1 }}>{children}</View>
}
