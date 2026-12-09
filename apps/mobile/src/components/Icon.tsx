import {
  type ColorName,
  type IconElement,
  type IconName,
  iconStroke,
  icons,
} from '@hinami/design'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Platform } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Props of Icon. */
export interface IconProps {
  readonly name: IconName
  readonly size?: number
  readonly color?: ColorName | (string & {})
}

/**
 * Draws the SVG version of an icon (web, Android, and as the iOS fallback).
 * @returns The icon as SVG.
 */
export function SvgIcon({ name, size = 22, color = 'ink' }: IconProps) {
  return (
    <IconDrawing elements={icons[name].elements} size={size} color={color} />
  )
}

/** Props of IconDrawing. */
export interface IconDrawingProps {
  /** The drawing on the 24 grid. */
  readonly elements: readonly IconElement[]
  readonly size: number
  readonly color?: ColorName | (string & {})
  /** Width of the lines on the 24 grid, when a line's own width is not set (default iconStroke). */
  readonly stroke?: number
}

/**
 * Draws icon elements on the 24 grid (the icons, and the marks of the top kinds).
 * @returns The drawing as SVG.
 */
export function IconDrawing({
  elements,
  size,
  color = 'ink',
  stroke = iconStroke,
}: IconDrawingProps) {
  const theme = useTheme()
  const tint = color in theme.colors ? theme.colors[color as ColorName] : color
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {elements.map((e, i) => {
        const paint = e.fill
          ? { fill: tint }
          : {
              fill: 'none',
              stroke: tint,
              strokeWidth: e.w ?? stroke,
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

/**
 * An icon: the SF Symbol (Light) on iOS, the matching SVG elsewhere.
 * Icons are decoration; give the control around it an accessibility label.
 */
export function Icon(props: IconProps) {
  const theme = useTheme()
  if (Platform.OS !== 'ios') return <SvgIcon {...props} />
  const { name, size = 22, color = 'ink' } = props
  const tint = color in theme.colors ? theme.colors[color as ColorName] : color
  return (
    <SymbolView
      name={icons[name].sf as SymbolViewProps['name']}
      size={size}
      weight="light"
      tintColor={tint}
      fallback={<SvgIcon {...props} />}
    />
  )
}
