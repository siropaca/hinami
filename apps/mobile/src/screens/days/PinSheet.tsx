import { printGap } from '@hinami/design'
import { useState } from 'react'
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn, PressableScale } from '../../components/Motion'
import { mealRowColumns, Rule, useContentWidth } from '../../components/Screen'
import { useChromeBottomSpace } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { PinMealVM, PinSheetVM } from './types'

/** Props of PinSheet. */
export interface PinSheetProps {
  readonly vm: PinSheetVM
  readonly onOpenMeal?: (mealId: string) => void
  readonly onChooseShop?: (mealId: string) => void
  /** ここで残す: opens the camera, and what is kept goes to a meal at this place. */
  readonly onRecordHere?: () => void
  /**
   * The place laid under the map, not over it (under the fold of the iPhone Duo held upright):
   * its foot clears the strip and the tab bar.
   */
  readonly beside?: boolean
}

/**
 * その場所の食事: the place, then the days eaten there, newest first, each as in 日々 (the day,
 * the time and the prints). The place is the title, so rows carry the day instead of the shop.
 * Under the title, ここで残す starts a record at the place (on a visit again, or one that was
 * not kept at the time).
 */
export function PinSheet({
  vm,
  onOpenMeal,
  onChooseShop,
  onRecordHere,
  beside,
}: PinSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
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
      <View style={{ gap: s('space1') }}>
        <Text variant="title" accessibilityRole="header">
          {vm.title}
        </Text>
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
      {vm.recordAt ? (
        <RecordHere onPress={onRecordHere} style={{ marginTop: s('space4') }} />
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
 * ここで残す: a quiet capsule (a hairline frame with ink words and the camera), as the other
 * quiet buttons. Gold stays for the strip's camera: the sheet is for looking back at the place,
 * and the way to keep a meal here sits under its title without outshining it (作り手の指摘).
 */
function RecordHere({
  onPress,
  style,
}: {
  readonly onPress?: () => void
  readonly style?: ViewStyle
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="ここで残す"
      accessibilityHint="カメラが開きます。残したものは、この場所の食事に入ります"
      style={({ pressed }) => [
        {
          alignSelf: 'flex-start',
          minHeight: 44,
          paddingLeft: s('space3') + 2,
          paddingRight: s('space4'),
          borderRadius: 22,
          borderWidth: 1,
          borderColor: colors.rule,
          backgroundColor: pressed ? colors.surface : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space2'),
        },
        style,
      ]}
    >
      <Icon name="camera" size={18} color="ink" />
      <Text variant="subhead" color="ink" style={{ fontWeight: '500' }}>
        ここで残す
      </Text>
    </Pressable>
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
        <TextLink onPress={() => onChooseShop?.(meal.mealId)}>
          店を選ぶ
        </TextLink>
      ) : null}
    </View>
  )
}
