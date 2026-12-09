import { groupMarkOf } from '@hinami/design'
import { IconDrawing } from './Icon'

/** Props of GroupMark. */
export interface GroupMarkProps {
  /** The item's top kind (Kind.group), if it has a kind. */
  readonly group?: string
  readonly size: number
  /** The ink, as a color value (colors.rule for a watermark, colors.ink in a frame). */
  readonly color: string
  /** Width of the lines as drawn, in points (the marks are drawn with 1.5 on the 24 grid). */
  readonly lineWidth?: number
}

/** The mark of an item's top kind (groupMarks), or the dish under its lid while it has no kind. */
export function GroupMark({ group, size, color, lineWidth }: GroupMarkProps) {
  return (
    <IconDrawing
      elements={groupMarkOf(group)}
      size={size}
      color={color}
      stroke={lineWidth === undefined ? undefined : (lineWidth * 24) / size}
    />
  )
}
