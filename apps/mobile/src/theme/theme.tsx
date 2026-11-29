import {
  type Appearance,
  type FontPlatform,
  type FontRole,
  fontFamilies,
  type Palette,
  paletteFor,
  type SpaceName,
  space,
} from '@hinami/design'
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  AccessibilityInfo,
  Platform,
  useColorScheme,
  useWindowDimensions,
} from 'react-native'

/** Everything a component needs to draw itself on the paper layer. */
export interface Theme {
  readonly appearance: Appearance
  readonly highContrast: boolean
  readonly colors: Palette
  /**
   * Extra text size multiplier on top of the OS setting. 1 in the app; the gallery
   * raises it to show the large text sizes on web, where the OS setting does not reach.
   */
  readonly textScale: number
  readonly reduceMotion: boolean
  readonly platform: FontPlatform
}

const ThemeContext = createContext<Theme | null>(null)

/** Props of ThemeProvider. Leave a prop out to follow the OS setting. */
export interface ThemeProviderProps {
  readonly appearance?: Appearance
  readonly highContrast?: boolean
  readonly textScale?: number
  readonly reduceMotion?: boolean
  readonly children: ReactNode
}

/**
 * Follows an OS accessibility flag and its changes.
 * @param read - Reads the current value.
 * @param event - Change event name.
 * @returns The current value.
 */
function useAccessibilityFlag(
  read: () => Promise<boolean>,
  event:
    | 'boldTextChanged'
    | 'reduceMotionChanged'
    | 'darkerSystemColorsChanged',
): boolean {
  const [value, setValue] = useState(false)
  useEffect(() => {
    let alive = true
    read()
      .then((v) => {
        if (alive) setValue(v)
      })
      .catch(() => undefined)
    const sub = AccessibilityInfo.addEventListener(event, (v: boolean) =>
      setValue(v),
    )
    return () => {
      alive = false
      sub.remove()
    }
  }, [read, event])
  return value
}

const readDarker = () =>
  Platform.OS === 'ios'
    ? AccessibilityInfo.isDarkerSystemColorsEnabled()
    : Promise.resolve(false)
const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled()

/** Provides the theme. Nest it to show another appearance (the camera, the gallery). */
export function ThemeProvider(props: ThemeProviderProps) {
  const scheme = useColorScheme()
  const osDarker = useAccessibilityFlag(readDarker, 'darkerSystemColorsChanged')
  const osReduceMotion = useAccessibilityFlag(
    readReduceMotion,
    'reduceMotionChanged',
  )
  const appearance: Appearance =
    props.appearance ?? (scheme === 'dark' ? 'dark' : 'light')
  const highContrast = props.highContrast ?? osDarker
  const reduceMotion = props.reduceMotion ?? osReduceMotion
  const textScale = props.textScale ?? 1
  const value = useMemo<Theme>(
    () => ({
      appearance,
      highContrast,
      colors: paletteFor(appearance, highContrast),
      textScale,
      reduceMotion,
      platform:
        Platform.OS === 'ios' || Platform.OS === 'android'
          ? Platform.OS
          : 'web',
    }),
    [appearance, highContrast, textScale, reduceMotion],
  )
  return (
    <ThemeContext.Provider value={value}>
      {props.children}
    </ThemeContext.Provider>
  )
}

/**
 * Reads the current theme.
 * @returns The theme from the nearest ThemeProvider.
 */
export function useTheme(): Theme {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme needs a ThemeProvider')
  return theme
}

/**
 * The effective text size multiplier (OS setting times the theme's extra scale).
 * @returns Multiplier, 1 at the default size.
 */
export function useTextScale(): number {
  const { textScale } = useTheme()
  const { fontScale } = useWindowDimensions()
  return (Platform.OS === 'web' ? 1 : fontScale) * textScale
}

/**
 * Spacing that grows with the text size, so large text keeps its breathing room.
 * @returns A function from a spacing name (or a raw number) to points.
 */
export function useSpace(): (s: SpaceName | number) => number {
  const scale = useTextScale()
  const grow = 1 + Math.min(Math.max(scale - 1, 0), 2) * 0.5
  return (s) => Math.round((typeof s === 'number' ? s : space[s]) * grow)
}

/**
 * Resolves a font role to the family and weight for the current platform.
 * @param role - Font role from the type scale.
 * @param platform - Current platform.
 * @returns Style fields for a Text.
 */
export function fontOf(
  role: FontRole,
  platform: FontPlatform,
): { fontFamily?: string; fontWeight?: '400' | '500' | '600' } {
  const fontFamily = fontFamilies[platform][role]
  if (platform !== 'web') return fontFamily ? { fontFamily } : {}
  if (role === 'minchoBold') return { fontFamily, fontWeight: '600' }
  return fontFamily ? { fontFamily, fontWeight: '400' } : {}
}
