import { printGap, screenMargin } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { ScrollView } from 'react-native'
import type { MealFocus, ThumbVM } from '../screens/types'
import { useSpace } from '../theme/theme'
import { ItemThumb } from './ItemThumb'
import { PressableScale } from './Motion'
import { Thumb } from './Photo'
import { mealRowColumns } from './Screen'

/** Props of MealPrints. */
export interface MealPrintsProps {
  /** Every item of the meal, in the order they were kept. */
  readonly thumbs: readonly ThumbVM[]
  /** The meal's own photos (a menu, the shop), after the items. */
  readonly mealPhotos: readonly Photo[]
  /** Width between the margins: three prints fill it on an iPhone. */
  readonly width: number
  /** The margin on either side, which the row reaches into as it scrolls. */
  readonly bleed?: number
  /** Opens 食事の詳細 at the print that was pressed. */
  readonly onOpen?: (at: MealFocus) => void
}

/**
 * A meal's row of prints (日々, その日の記録, その場所の食事): every item, then the meal's own
 * photos, at one size. Three fill the width on an iPhone; the rest lie to the right and the row
 * scrolls sideways, reaching into the margin so the next print shows at the edge. A print opens
 * 食事の詳細 at its own spot.
 */
export function MealPrints({
  thumbs,
  mealPhotos,
  width,
  bleed = screenMargin,
  onOpen,
}: MealPrintsProps) {
  const s = useSpace()
  const gap = s(printGap)
  const columns = mealRowColumns(width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // A row that fits does not move, so a sideways swipe on it still turns the day sheet.
      alwaysBounceHorizontal={false}
      style={{ marginHorizontal: -bleed }}
      contentContainerStyle={{ paddingHorizontal: bleed, gap }}
    >
      {thumbs.map((t) => (
        <PressableScale
          key={t.itemId}
          onPress={onOpen ? () => onOpen({ itemId: t.itemId }) : undefined}
          disabled={!onOpen}
          accessibilityRole={onOpen ? 'button' : undefined}
          accessibilityLabel={t.name ?? t.kindName}
          accessibilityHint={
            onOpen ? '食事の詳細で、この品を開きます' : undefined
          }
        >
          <ItemThumb t={t} size={size} showKind />
        </PressableScale>
      ))}
      {mealPhotos.map((p) => (
        <PressableScale
          key={p.id}
          onPress={onOpen ? () => onOpen({ mealPhotoId: p.id }) : undefined}
          disabled={!onOpen}
          accessibilityRole={onOpen ? 'button' : undefined}
          accessibilityLabel="食事の写真"
          accessibilityHint={
            onOpen ? '食事の詳細で、食事の写真を開きます' : undefined
          }
        >
          <Thumb photo={p} size={size} />
        </PressableScale>
      ))}
    </ScrollView>
  )
}
