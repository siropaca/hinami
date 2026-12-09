import { View } from 'react-native'
import type { ThumbVM } from '../screens/types'
import { Thumb } from './Photo'
import { useSamplePrintStyle } from './Sample'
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
  const sample = useSamplePrintStyle()
  const print = t.photo ? (
    <Thumb photo={t.photo} size={size} crop={t.crop} />
  ) : (
    <Slip
      name={t.name ?? ''}
      size={size}
      kind={showKind ? t.kindName : undefined}
      group={t.kindGroup}
    />
  )
  return sample ? <View style={sample}>{print}</View> : print
}
