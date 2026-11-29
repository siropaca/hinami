import type { ThumbVM } from '../screens/types'
import { Thumb } from './Photo'
import { Slip } from './Slip'

/** Props of ItemThumb. */
export interface ItemThumbProps {
  readonly t: ThumbVM
  readonly size: number
  /** Show the kind on the slip (large slips only). */
  readonly showKind?: boolean
}

/** A square thumbnail of an item: its photo (or its part), or the slip with its name. */
export function ItemThumb({ t, size, showKind }: ItemThumbProps) {
  if (t.photo) return <Thumb photo={t.photo} size={size} crop={t.crop} />
  return (
    <Slip
      name={t.name ?? ''}
      size={size}
      kind={showKind ? t.kindName : undefined}
      seal={t.kindSeal}
    />
  )
}
