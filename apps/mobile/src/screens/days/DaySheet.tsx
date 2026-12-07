import { useMemo } from 'react'
import { PanResponder, ScrollView, View } from 'react-native'
import { FadeIn } from '../../components/Motion'
import { useSideBand } from '../../components/PhoneFrame'
import { Rule } from '../../components/Screen'
import { useChromeBottomSpace } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { MealRow } from '../DaysScreen'
import { TurnButton } from './CalendarScreen'
import type { DaySheetVM } from './types'

/** Props of DaySheet. */
export interface DaySheetProps {
  readonly vm: DaySheetVM
  /** Turns the sheet to another day with records. */
  readonly onDay?: (id: string) => void
  readonly onOpenMeal?: (mealId: string) => void
  readonly onChooseShop?: (mealId: string) => void
}

/**
 * The sheet of one day, opened from a date on 暦 over the calendar: the day's heading and its
 * meals as on 日々. The round buttons and a sideways swipe turn to the days with records on
 * either side, as the month turns on 暦, so days can be looked through one after another; pulling
 * the sheet down returns to the calendar where it was. On a spread's right page the day is
 * chosen on the calendar on the left page instead, which rings it: no ‹ › and no swipe, and its
 * foot clears the strip.
 */
export function DaySheet({
  vm,
  onDay,
  onOpenMeal,
  onChooseShop,
}: DaySheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  // On a spread's right page, beside the calendar the day was chosen on.
  const beside = useSideBand()?.besideList === true
  const chrome = useChromeBottomSpace()
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !beside &&
          Math.abs(g.dx) > 14 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderRelease: (_, g) => {
          if (g.dx > 50 && vm.older) onDay?.(vm.older)
          if (g.dx < -50 && vm.newer) onDay?.(vm.newer)
        },
      }),
    [vm.older, vm.newer, onDay, beside],
  )
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingHorizontal: s('space5'),
        paddingTop: s('space6'),
        paddingBottom: beside ? chrome + s('space6') : s('space10'),
      }}
    >
      <View {...swipe.panHandlers}>
        <DaySheetHead
          vm={vm}
          onDay={beside ? undefined : onDay}
          turns={!beside}
        />
        <Rule style={{ marginTop: s('space5'), marginBottom: s('space5') }} />
        {/* Keyed by the day, so each turn fades the new day in. */}
        <View key={vm.id} style={{ gap: s('space6') }}>
          {vm.meals.map((m, i) => (
            <FadeIn key={m.id} index={i}>
              <MealRow
                meal={m}
                onOpen={onOpenMeal}
                onChooseShop={onChooseShop}
              />
            </FadeIn>
          ))}
        </View>
      </View>
    </ScrollView>
  )
}

/** The day's heading, with the buttons that turn to the days on either side. */
function DaySheetHead({
  vm,
  onDay,
  turns,
}: {
  readonly vm: DaySheetVM
  readonly onDay?: (id: string) => void
  /** Shows the buttons (not beside the calendar, where days are chosen on it). */
  readonly turns: boolean
}) {
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  const { older, newer } = vm
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={vm.a11yLabel}
        style={{
          flex: 1,
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'baseline',
          gap: stacked ? 0 : s('space2'),
        }}
      >
        <Text variant="title">{vm.heading}</Text>
        {vm.note ? (
          <Text variant="footnote" color="inkSecondary">
            {vm.note}
          </Text>
        ) : null}
      </View>
      {turns ? (
        <View style={{ flexDirection: 'row', gap: s('space2') }}>
          <TurnButton
            dir="older"
            label="前の記録の日"
            onPress={older ? () => onDay?.(older) : undefined}
          />
          <TurnButton
            dir="newer"
            label="次の記録の日"
            onPress={newer ? () => onDay?.(newer) : undefined}
          />
        </View>
      ) : null}
    </View>
  )
}
