import type { ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Props of PhotoCorners. */
export interface PhotoCornersProps {
  /** Width of the slot (square unless height is given). */
  readonly size: number
  readonly height?: number
  /** A centered hint inside the slot. */
  readonly children?: ReactNode
}

/**
 * An empty place for a photo, shown the way an album keeps it: four small photo corners that
 * wait for a print. Used instead of dashed boxes wherever something will be placed later.
 */
export function PhotoCorners({ size, height, children }: PhotoCornersProps) {
  const { colors } = useTheme()
  const w = size
  const h = height ?? size
  const c = Math.max(8, Math.round(Math.min(w, h) * 0.14))
  const corner = (d: string) => (
    <Path d={d} fill={colors.rule} stroke={colors.rule} strokeWidth={0.5} />
  )
  return (
    <View
      style={{
        width: w,
        height: h,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden={!children}
      importantForAccessibility={children ? 'auto' : 'no-hide-descendants'}
    >
      <Svg
        width={w}
        height={h}
        style={{ position: 'absolute', top: 0, left: 0 }}
        aria-hidden
      >
        {corner(`M0 0H${c}L0 ${c}Z`)}
        {corner(`M${w} 0H${w - c}L${w} ${c}Z`)}
        {corner(`M0 ${h}H${c}L0 ${h - c}Z`)}
        {corner(`M${w} ${h}H${w - c}L${w} ${h - c}Z`)}
      </Svg>
      {children}
    </View>
  )
}
