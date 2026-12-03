import {
  createContext,
  type ReactNode,
  useContext,
  useId,
  useState,
} from 'react'
import { View, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/**
 * How faint a sample stands on the paper (the share of ink left). Names keep about 3:1 and the
 * small notes about 2:1 on both papers; prints are left at about 40% on light paper and 50% on
 * dark, where warm photos otherwise sink into brown. With Increase Contrast, words keep more.
 */
const sampleLook = {
  light: { words: 0.5, prints: 0.8 },
  dark: { words: 0.5, prints: 1 },
} as const

/** Extra ink for words with Increase Contrast. */
const highContrastLift = 0.15

const InSample = createContext(false)

/**
 * Whether this part is drawn inside a sample.
 * @returns True inside Sample.
 */
export function useInSample(): boolean {
  return useContext(InSample)
}

/**
 * The look of a print inside a sample: on top of the sample's own faintness, a little fainter
 * and with half its color.
 * @returns Style for the print's frame, or undefined outside a sample.
 */
export function useSamplePrintStyle(): ViewStyle | undefined {
  const inSample = useInSample()
  const { appearance } = useTheme()
  if (!inSample) return undefined
  return {
    opacity: sampleLook[appearance].prints,
    // The web mock fades the color here. iOS cannot (React Native's filter there takes only
    // brightness and opacity), so the app's bundled sample photos carry the fade in the file.
    filter: 'saturate(0.5)',
  } as ViewStyle
}

/** Where the fade into the paper begins, as a share of the sample's height or width. */
const fadeFrom = 0.35

/**
 * The sample a page shows before its first record: the page as it will be, drawn faint and
 * melting into the paper toward its end, like the ghosted previews of a filled screen that
 * well-made apps leave in an empty state. It carries no label: the faintness and the fade say it
 * is not a record yet, and the page's one sentence says what will come. It cannot be pressed;
 * VoiceOver reads it as one element that begins with 見本. It is not data: nothing counts it,
 * and once the first record is kept it does not come back.
 */
export function Sample({
  label,
  fade = 'down',
  children,
}: {
  /** What VoiceOver reads after 見本 (家のパスタと赤ワイン、...). */
  readonly label: string
  /** Which way it melts into the paper: down a page, or along a row (the shelf). */
  readonly fade?: 'down' | 'across'
  readonly children: ReactNode
}) {
  const { appearance, highContrast, colors } = useTheme()
  const id = useId().replace(/:/g, '')
  const [box, setBox] = useState({ width: 0, height: 0 })
  const words =
    sampleLook[appearance].words + (highContrast ? highContrastLift : 0)
  const down = fade === 'down'
  const { width: w, height: h } = box
  return (
    <InSample.Provider value>
      <View
        accessible
        accessibilityLabel={`見本。${label}`}
        pointerEvents="none"
        onLayout={(e) =>
          setBox({
            width: e.nativeEvent.layout.width,
            height: e.nativeEvent.layout.height,
          })
        }
      >
        <View style={{ opacity: words }}>{children}</View>
        {w > 0 && h > 0 ? (
          <Svg
            width={w}
            height={h}
            style={{ position: 'absolute', left: 0, top: 0 }}
            aria-hidden
          >
            <Defs>
              <LinearGradient
                id={`sampleFade${id}`}
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={0}
                x2={down ? 0 : w}
                y2={down ? h : 0}
              >
                <Stop
                  offset={fadeFrom}
                  stopColor={colors.paper}
                  stopOpacity={0}
                />
                <Stop offset={1} stopColor={colors.paper} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width={w} height={h} fill={`url(#sampleFade${id})`} />
          </Svg>
        ) : null}
      </View>
    </InSample.Provider>
  )
}
