import { type ReactNode, useEffect, useRef } from 'react'
import { Animated, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/theme'

/** Corner radius of sheets (the OS decides it on iOS; the stand-in matches iOS 26). */
const sheetRadius = 34

/** The large detent: the sheet rises to just under the status bar. */
export const largeDetent = 1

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
 * @param detents - Heights the sheet can rest at, as fractions of the screen.
 * @returns Options to pass to <Stack.Screen options={...} />.
 */
export function sheetOptions(detents: readonly number[] = [0.62, 1]) {
  if (Platform.OS === 'web') {
    return {
      presentation: 'transparentModal' as const,
      animation: 'fade' as const,
      contentStyle: { backgroundColor: 'transparent' },
    }
  }
  return {
    presentation: 'formSheet' as const,
    sheetAllowedDetents: [...detents],
    sheetGrabberVisible: true,
    sheetCornerRadius: sheetRadius,
  }
}

/** Props of SheetFrame. */
export interface SheetFrameProps {
  readonly children: ReactNode
  /** Height on web, as a fraction of the screen (the first detent). */
  readonly detent?: number
  /** Called when the dimmed area is tapped (web). */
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
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper }}>{children}</View>
    )
  }
  return (
    <WebSheet detent={detent} onClose={onClose}>
      {children}
    </WebSheet>
  )
}

/**
 * The web stand-in of the OS sheet: the screen behind dims while the sheet rises on a soft spring.
 * @returns Sheet over a dimmed backdrop.
 */
function WebSheet({ children, detent = 0.62, onClose }: SheetFrameProps) {
  const { colors, appearance, reduceMotion } = useTheme()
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
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [80, 0] })
  const insets = useSafeAreaInsets()
  // The large sheet stops under the status bar, as the OS's does.
  const large = detent >= largeDetent
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        paddingTop: large ? insets.top + largeSheetGap : 0,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: v,
        }}
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="閉じる"
          style={{
            flex: 1,
            backgroundColor:
              appearance === 'light'
                ? 'rgba(22,19,15,0.28)'
                : 'rgba(0,0,0,0.5)',
          }}
        />
      </Animated.View>
      <Animated.View
        style={{
          height: large ? undefined : `${Math.round(detent * 100)}%`,
          flex: large ? 1 : undefined,
          marginHorizontal: 6,
          marginBottom: 6,
          borderRadius: sheetRadius,
          backgroundColor: colors.paper,
          overflow: 'hidden',
          boxShadow: '0 -8px 32px rgba(0,0,0,0.18)',
          transform: [{ translateY }],
        }}
      >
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
        <View style={{ flex: 1 }}>{children}</View>
      </Animated.View>
    </View>
  )
}
