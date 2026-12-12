import { View } from 'react-native'
import Svg, { Circle, Line, Path } from 'react-native-svg'
import { useTheme } from '../../theme/theme'

/** Props of Binding. */
export interface BindingProps {
  /** Height of the spine to stitch. */
  readonly height: number
  /** Width of the strip beside the spine. */
  readonly width?: number
  /**
   * cover: the ink cloth of the album (drawn inside Cloth, where `paper` is the cloth and `ink`
   * the pale thread). page: an inner page, where only the holes show, faintly.
   */
  readonly tone?: 'cover' | 'page'
}

/**
 * The stitched spine of a Japanese bound book (四つ目綴じ): four holes along the spine, the
 * thread running between them and wrapping round the edge. It is the album's own mark
 * (direction.md "アルバムの作法"): the cover, the inner pages and the entrances on カレンダー all
 * carry it.
 * Decoration only, so it is hidden from screen readers.
 */
export function Binding({ height, width = 22, tone = 'cover' }: BindingProps) {
  const { colors } = useTheme()
  const hx = Math.round(width * 0.55)
  const inset = Math.max(12, height * 0.1)
  const holes = [0, 1, 2, 3].map((i) => inset + ((height - inset * 2) * i) / 3)
  const top = holes[0] ?? 0
  const bottom = holes[3] ?? height
  const cover = tone === 'cover'
  const thread = colors.ink
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height }}
    >
      <Svg width={width} height={height} aria-hidden>
        {cover ? (
          <>
            <Path
              d={`M${hx} 0 V${top} M${hx} ${bottom} V${height} M${hx} ${top} V${bottom}`}
              stroke={thread}
              strokeWidth={1.2}
              strokeOpacity={0.86}
              fill="none"
            />
            {holes.map((y) => (
              <Line
                key={`wrap-${y}`}
                x1={0}
                y1={y}
                x2={hx}
                y2={y}
                stroke={thread}
                strokeWidth={1.2}
                strokeOpacity={0.86}
              />
            ))}
            <Line
              x1={width - 0.5}
              y1={0}
              x2={width - 0.5}
              y2={height}
              stroke={colors.ink}
              strokeOpacity={0.22}
              strokeWidth={1}
            />
          </>
        ) : null}
        {holes.map((y) => (
          <Circle
            key={`hole-${y}`}
            cx={hx}
            cy={y}
            r={cover ? 1.9 : 1.6}
            fill={colors.paper}
            stroke={cover ? thread : colors.rule}
            strokeWidth={cover ? 1 : 0.9}
          />
        ))}
      </Svg>
    </View>
  )
}
