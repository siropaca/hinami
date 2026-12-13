import {
  type ColorName,
  type IconName,
  iconStroke,
  icons,
} from '@hinami/design'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Props of Icon. */
export interface IconProps {
  readonly name: IconName
  readonly size?: number
  readonly color?: ColorName
}

/**
 * An icon, drawn from its SVG in packages/design (the same thin lines as the SF Symbol the iOS
 * app uses). Icons are decoration: the control around one carries the label that is read out.
 */
export function Icon({ name, size = 22, color = 'ink' }: IconProps) {
  const { colors } = useTheme()
  const tint = colors[color]
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {icons[name].elements.map((e, i) => {
        const paint = e.fill
          ? { fill: tint }
          : {
              fill: 'none',
              stroke: tint,
              strokeWidth: e.w ?? iconStroke,
              strokeLinecap: 'round' as const,
              strokeLinejoin: 'round' as const,
            }
        const key = `${e.el}-${i}`
        if (e.el === 'path') return <Path key={key} d={e.d} {...paint} />
        if (e.el === 'circle')
          return <Circle key={key} cx={e.cx} cy={e.cy} r={e.r} {...paint} />
        return (
          <Rect
            key={key}
            x={e.x}
            y={e.y}
            width={e.width}
            height={e.height}
            rx={e.rx}
            {...paint}
          />
        )
      })}
    </Svg>
  )
}
