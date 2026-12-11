import { printGap } from '@hinami/design'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { MenuPanel } from '../../components/Menu'
import { FadeIn, PressableScale } from '../../components/Motion'
import { mealRowColumns, Rule, useContentWidth } from '../../components/Screen'
import { useChromeBottomSpace } from '../../components/TabBarStandIn'
import { lineHeightOf, Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { addMenuItems, type RecordWay } from '../record/AddMenu'
import type { PinMealVM, PinSheetVM } from './types'

/** Props of PinSheet. */
export interface PinSheetProps {
  readonly vm: PinSheetVM
  readonly onOpenMeal?: (mealId: string) => void
  readonly onChooseShop?: (mealId: string) => void
  /**
   * ここで記録: opens the strip's ＋ menu under the button, and what is recorded goes to a meal at
   * this place.
   */
  readonly onRecordHere?: (way: RecordWay) => void
  /** Open the menu of ここで記録 from the start (the gallery shows it open). */
  readonly recordMenuOpen?: boolean
  /**
   * The place laid under the map, not over it (under the fold of the iPhone Duo held upright):
   * its foot clears the strip and the tab bar.
   */
  readonly beside?: boolean
}

/**
 * その場所の食事: the place, then the days eaten there, newest first, each as in 日々 (the day,
 * the time and the prints). The place is the title, so rows carry the day instead of the shop.
 * Beside the title, ここで記録 starts a record at the place (on a visit again, or one that was
 * not recorded at the time): a text button on the right, where the ways on to another screen go,
 * so the sheet stays about the meals at the place (作り手の指摘).
 */
export function PinSheet({
  vm,
  onOpenMeal,
  onChooseShop,
  onRecordHere,
  recordMenuOpen,
  beside,
}: PinSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const chrome = useChromeBottomSpace()
  const screenContent = useContentWidth()
  const [width, setWidth] = useState(screenContent)
  return (
    <ScrollView
      onLayout={(e) =>
        setWidth(Math.round(e.nativeEvent.layout.width) - s('space5') * 2)
      }
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingHorizontal: s('space5'),
        paddingTop: s('space6'),
        paddingBottom: beside ? chrome + s('space6') : s('space10'),
      }}
    >
      <View style={{ gap: s('space1'), zIndex: 2 }}>
        <View style={{ flexDirection: 'row', gap: s('space4'), zIndex: 2 }}>
          <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
            {vm.title}
          </Text>
          {vm.recordAt ? (
            <RecordHere
              onChoose={onRecordHere}
              initiallyOpen={recordMenuOpen}
              height={lineHeightOf('title', scale)}
            />
          ) : null}
        </View>
        <Text variant="footnote" color="inkSecondary">
          {vm.note}
        </Text>
      </View>
      {vm.privacy ? (
        <View
          style={{
            flexDirection: 'row',
            gap: s('space2'),
            alignItems: 'flex-start',
            marginTop: s('space3'),
          }}
        >
          <Icon name="lock" size={14} color="inkSecondary" />
          <Text variant="caption" color="inkSecondary" style={{ flex: 1 }}>
            {vm.privacy}
          </Text>
        </View>
      ) : null}
      <Rule style={{ marginTop: s('space5'), marginBottom: s('space5') }} />
      <View style={{ gap: s('space6') }}>
        {vm.meals.map((m, i) => (
          <FadeIn key={m.mealId} index={i}>
            <PinMeal
              meal={m}
              width={width}
              onOpen={onOpenMeal}
              onChooseShop={onChooseShop}
            />
          </FadeIn>
        ))}
      </View>
    </ScrollView>
  )
}

/**
 * ここで記録: a text button level with the title's first line, as the other ways on (すべて見る,
 * 並べ替え). Its touch area reaches 44pt even when the line is shorter. It opens the strip's ＋
 * menu under it (the OS menu on iOS), so the ways to record are the same everywhere.
 */
function RecordHere({
  onChoose,
  initiallyOpen,
  height,
}: {
  readonly onChoose?: (way: RecordWay) => void
  readonly initiallyOpen?: boolean
  /** The height of the title's first line, so the words sit level with it. */
  readonly height: number
}) {
  const [open, setOpen] = useState(initiallyOpen ?? false)
  const slop = Math.max(0, Math.ceil((44 - height) / 2))
  return (
    <View>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel="ここで記録"
        accessibilityHint="写真を撮る、写真を選択、写真なしで記録から選べます。記録したものは、この場所の食事に入ります"
        hitSlop={{ top: slop, bottom: slop, left: 8, right: 8 }}
        style={({ pressed }) => ({
          height,
          justifyContent: 'center',
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Text variant="subhead" color="gold" style={{ fontWeight: '500' }}>
          ここで記録
        </Text>
      </Pressable>
      {open ? (
        <MenuPanel
          items={addMenuItems(
            {
              onShoot: () => onChoose?.('shoot'),
              onPick: () => onChoose?.('pick'),
              onNoPhoto: () => onChoose?.('noPhoto'),
            },
            false,
          )}
          onDone={() => setOpen(false)}
          style={{ top: height + 6, right: 0 }}
        />
      ) : null}
    </View>
  )
}

/** One meal at the place: the day and time, then up to three prints. */
function PinMeal({
  meal,
  width,
  onOpen,
  onChooseShop,
}: {
  readonly meal: PinMealVM
  readonly width: number
  readonly onOpen?: (id: string) => void
  readonly onChooseShop?: (id: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const gap = s(printGap)
  const columns = mealRowColumns(width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  const stacked = scale >= 1.3
  return (
    <View style={{ gap: s('space2') }}>
      <PressableScale
        onPress={() => onOpen?.(meal.mealId)}
        accessibilityRole="button"
        accessibilityLabel={meal.a11yLabel}
        scaleTo={0.985}
        style={{ gap: s('space2') }}
      >
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            alignItems: stacked ? 'flex-start' : 'baseline',
            gap: stacked ? 0 : s('space2'),
          }}
        >
          <Text variant="name">{meal.heading}</Text>
          <Text
            variant="caption"
            color="inkSecondary"
            style={{ flexShrink: 1 }}
          >
            {[meal.note, meal.time, meal.place].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap }}>
          {meal.thumbs.map((t) => (
            <ItemThumb key={t.itemId} t={t} size={size} showKind />
          ))}
        </View>
      </PressableScale>
      {meal.more > 0 ? (
        <Text
          variant="caption"
          color="inkSecondary"
        >{`ほか${meal.more}品`}</Text>
      ) : null}
      {meal.undecided ? (
        <TextLink
          onPress={() => onChooseShop?.(meal.mealId)}
          style={{ alignSelf: 'flex-end' }}
        >
          場所を変更
        </TextLink>
      ) : null}
    </View>
  )
}
