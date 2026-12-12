import { printGap, screenMargin } from '@hinami/design'
import type { Photo } from '@hinami/domain'
import { ScrollView } from 'react-native'
import type { MealFocus, ThumbVM } from '../screens/types'
import { useSpace, useTextScale } from '../theme/theme'
import { ItemThumb } from './ItemThumb'
import { PressableScale } from './Motion'
import { Thumb } from './Photo'
import { mealRowColumns } from './Screen'
import { Text } from './Text'

/** Props of MealPrints. */
export interface MealPrintsProps {
  /** Every item of the meal, in the order they were kept. */
  readonly thumbs: readonly ThumbVM[]
  /** The meal's own photos (a menu, the shop), after the items. Friends never see them. */
  readonly mealPhotos?: readonly Photo[]
  /** Width between the margins. */
  readonly width: number
  /** How many prints fill the width; by default a meal row's (three on an iPhone). */
  readonly columns?: number
  /** The margin on either side, which the row reaches into as it scrolls. */
  readonly bleed?: number
  /** Draw the kind on a slip (a print without a photo). */
  readonly showKind?: boolean
  /** Words under a print, by item (the name a friend wrote under a photo). */
  readonly captions?: Readonly<Record<string, string | undefined>>
  /** Opens the meal's page at the print that was pressed. */
  readonly onOpen?: (at: MealFocus) => void
}

/**
 * A meal's row of prints (日々, その日の記録, その場所の食事, 検索, 友だち): every item, then the
 * meal's own photos, at one size. The first prints fill the width; the rest lie to the right and
 * the row scrolls sideways, reaching into the margin so the next print shows at the edge. A
 * print opens the meal's page at its own spot.
 */
export function MealPrints({
  thumbs,
  mealPhotos = [],
  width,
  columns: wanted,
  bleed = screenMargin,
  showKind = true,
  captions,
  onOpen,
}: MealPrintsProps) {
  const s = useSpace()
  const scale = useTextScale()
  const gap = s(printGap)
  const columns = wanted ?? mealRowColumns(width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // A row that fits does not move, so a sideways swipe on it still turns the day sheet.
      alwaysBounceHorizontal={false}
      style={{ marginHorizontal: -bleed }}
      contentContainerStyle={{
        paddingHorizontal: bleed,
        gap,
        alignItems: 'flex-start',
      }}
    >
      {thumbs.map((t) => {
        const caption = captions?.[t.itemId]
        return (
          <PressableScale
            key={t.itemId}
            onPress={onOpen ? () => onOpen({ itemId: t.itemId }) : undefined}
            disabled={!onOpen}
            accessibilityRole={onOpen ? 'button' : undefined}
            accessibilityLabel={t.name ?? t.kindName}
            accessibilityHint={onOpen ? 'この品の位置で開きます' : undefined}
            style={{ width: size, gap: s('space1') + 2 }}
          >
            <ItemThumb t={t} size={size} showKind={showKind} />
            {caption ? (
              <Text
                variant="nameSmall"
                numberOfLines={scale >= 1.3 ? undefined : 2}
              >
                {caption}
              </Text>
            ) : null}
          </PressableScale>
        )
      })}
      {mealPhotos.map((p) => (
        <PressableScale
          key={p.id}
          onPress={onOpen ? () => onOpen({ mealPhotoId: p.id }) : undefined}
          disabled={!onOpen}
          accessibilityRole={onOpen ? 'button' : undefined}
          accessibilityLabel="食事の写真"
          accessibilityHint={onOpen ? '食事の写真の位置で開きます' : undefined}
        >
          <Thumb photo={p} size={size} />
        </PressableScale>
      ))}
    </ScrollView>
  )
}
