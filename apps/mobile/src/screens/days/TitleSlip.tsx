import type { SpaceName } from '@hinami/design'
import type { ReactNode } from 'react'
import { View, type ViewStyle } from 'react-native'
import { ThemeProvider, useSpace, useTheme } from '../../theme/theme'

/**
 * The album's cloth, fixed in both papers: the cover and the closed albums on 暦 are the same
 * ink-dyed cloth whether the page around them is light or dark. Inside, the dark palette is in
 * force, so `paper` is the cloth, `ink` the thread and `gold` the gold of the title slip.
 */
export function Cloth({ children }: { readonly children: ReactNode }) {
  const outer = useTheme()
  return (
    <ThemeProvider
      appearance="dark"
      highContrast={outer.highContrast}
      textScale={outer.textScale}
      reduceMotion={outer.reduceMotion}
    >
      {children}
    </ThemeProvider>
  )
}

/** How much room the title slip has: small on the closed album in a card, roomy on the cover. */
export type TitleSlipSize = 'small' | 'regular' | 'roomy'

/** Frames (points) and inner room (space steps, or points when small) of the slip at each size. */
const slipRoom = {
  small: { edge: 2, frame: 1, padV: 3, padH: 3, gap: 0 },
  regular: { edge: 3, frame: 2, padV: 'space2', padH: 'space3', gap: 0 },
  roomy: { edge: 3, frame: 2, padV: 'space5', padH: 'space4', gap: 'space2' },
} as const

/**
 * The title slip pasted on a bound book's cover (題簽): gold paper on the ink cloth, framed by a
 * line and a finer one inside it in the cloth's color. It holds only the title (「2026」「秋」);
 * everything else is written outside it. Draw it inside Cloth, where `paper` is the cloth.
 */
export function TitleSlip({
  children,
  style,
  size = 'regular',
}: {
  readonly children: ReactNode
  readonly style?: ViewStyle
  readonly size?: TitleSlipSize
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const room = slipRoom[size]
  // The small slip sits on an object whose words do not grow, so its room does not grow either.
  const fit = (v: SpaceName | number) =>
    size === 'small' && typeof v === 'number' ? v : s(v)
  return (
    <View
      style={[
        {
          backgroundColor: colors.gold,
          borderRadius: 1.5,
          padding: room.edge,
        },
        style,
      ]}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: colors.paper,
          borderRadius: 1,
          padding: room.frame,
        }}
      >
        <View
          style={{
            borderWidth: 0.6,
            borderColor: colors.paper,
            borderRadius: 0.5,
            paddingVertical: fit(room.padV),
            paddingHorizontal: fit(room.padH),
            alignItems: 'center',
            gap: fit(room.gap),
          }}
        >
          {children}
        </View>
      </View>
    </View>
  )
}

/**
 * Reads the slip's title from an album title: 2026 秋のアルバム → 2026 and 秋 (a year's album
 * has no season).
 * @param title - The album title (or a sentence that starts with it).
 * @returns Year and season.
 */
export function slipTitle(title: string): {
  readonly year: string
  readonly season?: string
} {
  const m = /^(\d{4})\s*(.*?)のアルバム/.exec(title)
  if (!m) return { year: title }
  const season = m[2] && m[2] !== '年' ? m[2] : undefined
  return { year: m[1] ?? title, season }
}
