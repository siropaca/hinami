import { quietMotion, textStyles, unitGap } from '@hinami/design'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, PanResponder, Pressable, View } from 'react-native'
import { GlassIconButton } from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { TabWordmark } from '../../components/Logo'
import { FadeIn, PressableScale } from '../../components/Motion'
import { selectedA11y, useSpreadSelected } from '../../components/Ribbon'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { type DaysView, daysToolbar } from '../DaysScreen'
import { AlbumEntrance } from './AlbumEntrance'
import type { CalendarDayVM, CalendarVM, MonthVM } from './types'

/** Sunday first, as Japanese wall calendars are. */
const weekdays = ['日', '月', '火', '水', '木', '金', '土'] as const

/** Gap between the prints of the calendar. */
const cellGap = 5

/** Props of CalendarScreen. */
export interface CalendarScreenProps {
  readonly vm: CalendarVM
  /** Month shown ("2026-11"); this month when left out. */
  readonly monthId?: string
  readonly onMonth?: (id: string) => void
  readonly onOpenDay?: (dayId: string) => void
  readonly onOpenAlbum?: (id: string) => void
  readonly onView?: (v: DaysView) => void
  readonly onSettings?: () => void
}

/**
 * The day laid beside the calendar before one is chosen: the newest day with records in the
 * month shown, or, when the month has none yet, the newest day with records of all.
 * @param vm - The calendar.
 * @param monthId - The month shown (this month unless given).
 * @returns The day's id, or undefined when nothing has been kept.
 */
export function newestKeptDay(
  vm: CalendarVM,
  monthId?: string,
): string | undefined {
  const month = monthId
    ? vm.months.find((m) => m.id === monthId)
    : vm.months[vm.months.length - 1]
  const newest = (days: readonly CalendarDayVM[]) =>
    [...days].reverse().find((d) => d.kept)?.id
  return newest(month?.days ?? []) ?? newest(vm.months.flatMap((m) => m.days))
}

/**
 * 日々, the カレンダー view: a month at a time, turned like a wall calendar. Each day with records shows
 * its one print; other days only their numeral, in pale ink. Nothing is counted or totaled.
 * The album of the season that has just ended waits at the head of the month where the seasons
 * change. At the largest text size the month becomes a list of days.
 */
export function CalendarScreen({
  vm,
  monthId,
  onMonth,
  onOpenDay,
  onOpenAlbum,
  onView,
  onSettings,
}: CalendarScreenProps) {
  const s = useSpace()
  const scale = useTextScale()
  const index = Math.max(
    0,
    monthId
      ? vm.months.findIndex((m) => m.id === monthId)
      : vm.months.length - 1,
  )
  const month = vm.months[index] ?? vm.months[vm.months.length - 1]
  const older = vm.months[index - 1]
  const newer = vm.months[index + 1]
  const turn = useMonthTurn(index)
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderRelease: (_, g) => {
          if (g.dx > 50 && older) onMonth?.(older.id)
          if (g.dx < -50 && newer) onMonth?.(newer.id)
        },
      }),
    [older, newer, onMonth],
  )
  if (!month) return null
  const list = scale >= 2
  const toolbar = daysToolbar({ view: 'calendar', onView, onSettings })
  return (
    <Screen header={<TabWordmark />} toolbar={toolbar}>
      <View style={{ height: s('space4') }} />
      <MonthHeader
        month={month}
        onOlder={older ? () => onMonth?.(older.id) : undefined}
        onNewer={newer ? () => onMonth?.(newer.id) : undefined}
      />
      <Animated.View {...swipe.panHandlers} style={turn}>
        {month.albums.length > 0 ? (
          <View style={{ gap: s('space3'), marginTop: s('space5') }}>
            {month.albums.map((a) => (
              <AlbumEntrance key={a.id} album={a} onOpen={onOpenAlbum} />
            ))}
          </View>
        ) : null}
        <View style={{ marginTop: s('space6') }}>
          {list ? (
            <DayList month={month} onOpenDay={onOpenDay} />
          ) : (
            <MonthGrid key={month.id} month={month} onOpenDay={onOpenDay} />
          )}
        </View>
        <MonthGuide month={month} empty={vm.empty} />
      </Animated.View>
    </Screen>
  )
}

/**
 * Slides the month in from the side it was turned from (quiet motion; a fade with Reduce Motion).
 * @param index - Index of the month shown.
 * @returns Animated style for the month body.
 */
function useMonthTurn(index: number) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(1)).current
  const prev = useRef(index)
  const dir = useRef(0)
  useEffect(() => {
    if (prev.current === index) return
    dir.current = index < prev.current ? -1 : 1
    prev.current = index
    v.setValue(0)
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.enterMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [index, v])
  const translateX = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : dir.current * 28, 0],
  })
  return { opacity: v, transform: [{ translateX }] }
}

/** The year beside the month numeral: Cormorant too, a size smaller (28pt, capped like it). */
const yearSize = { size: 28, lineHeight: 30, cap: 1.2 } as const

/**
 * The month numeral in Cormorant, 月 in small mincho, the year in Cormorant, and the turning
 * buttons. No totals: HINAMI does not count records up.
 */
function MonthHeader({
  month,
  onOlder,
  onNewer,
}: {
  readonly month: MonthVM
  readonly onOlder?: () => void
  readonly onNewer?: () => void
}) {
  const s = useSpace()
  const y = Math.min(useTextScale(), yearSize.cap)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={month.a11yLabel}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline' }}
      >
        <Text variant="dateDisplay" style={{ fontVariant: ['lining-nums'] }}>
          {String(month.m)}
        </Text>
        <Text
          variant="name"
          maxScale={2}
          style={{
            marginLeft: unitGap(textStyles.dateDisplay.size),
            marginRight: s('space3'),
          }}
        >
          月
        </Text>
        <Text
          variant="rank"
          color="inkSecondary"
          style={{
            fontSize: yearSize.size * y,
            lineHeight: yearSize.lineHeight * y,
          }}
        >
          {String(month.y)}
        </Text>
      </View>
      {onOlder || onNewer ? (
        <View
          style={{
            flexDirection: 'row',
            gap: s('space2'),
            marginBottom: 4,
          }}
        >
          <TurnButton
            dir="older"
            onPress={onOlder}
            label={`前の月、${month.m === 1 ? 12 : month.m - 1}月`}
          />
          <TurnButton
            dir="newer"
            onPress={onNewer}
            label={`次の月、${month.m === 12 ? 1 : month.m + 1}月`}
          />
        </View>
      ) : null}
    </View>
  )
}

/**
 * A round glass button that turns to the month or the day on one side (kept in place, faded when
 * there is nothing that way). カレンダー and the day sheet share it.
 */
export function TurnButton({
  dir,
  onPress,
  label,
}: {
  readonly dir: 'older' | 'newer'
  readonly onPress?: () => void
  readonly label: string
}) {
  return (
    <View
      style={{ opacity: onPress ? 1 : 0.3 }}
      accessibilityElementsHidden={!onPress}
      importantForAccessibility={onPress ? 'auto' : 'no-hide-descendants'}
    >
      <GlassIconButton
        icon={dir === 'older' ? 'back' : 'forward'}
        label={label}
        onPress={onPress}
        size={40}
      />
    </View>
  )
}

/** The grid: weekday labels and one square per day. */
function MonthGrid({
  month,
  onOpenDay,
}: {
  readonly month: MonthVM
  readonly onOpenDay?: (id: string) => void
}) {
  const width = useContentWidth()
  const s = useSpace()
  const cell = Math.floor((width - cellGap * 6) / 7)
  const slots: (CalendarDayVM | undefined)[] = [
    ...Array.from({ length: month.lead }, () => undefined),
    ...month.days,
  ]
  const weeks: (CalendarDayVM | undefined)[][] = []
  for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7))
  return (
    <View style={{ gap: s('space2') + 2 }}>
      <View
        style={{ flexDirection: 'row', gap: cellGap }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {weekdays.map((w) => (
          <Text
            key={w}
            variant="caption2"
            color="inkSecondary"
            align="center"
            style={{ width: cell }}
          >
            {w}
          </Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <FadeIn
          // biome-ignore lint/suspicious/noArrayIndexKey: weeks are positional
          key={wi}
          index={wi}
          style={{ flexDirection: 'row', gap: cellGap }}
        >
          {week.map((day, di) =>
            day ? (
              <DayCell key={day.id} day={day} size={cell} onOpen={onOpenDay} />
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: empty leading places
              <View key={`lead-${di}`} style={{ width: cell }} />
            ),
          )}
        </FadeIn>
      ))}
    </View>
  )
}

/** Width of the ink ring around the date open on the other page of a spread. */
const selectedRing = 1.5

/**
 * One day: its date numeral, then its print. A day without records draws no frame, only the
 * numeral in pale ink, before the first record too (a calendar shows every date). Today carries
 * a thin gold ring around its numeral. The day open on the other page of a spread (iPhone Duo)
 * carries an ink ring, around today's gold one when it is today: gold stays for today, and the
 * ring tells which day the other page shows. Every ring is a true circle, as wide for 2 as for
 * 29, so it never stretches into an oval (作り手の指摘). No counts.
 */
function DayCell({
  day,
  size,
  onOpen,
}: {
  readonly day: CalendarDayVM
  readonly size: number
  readonly onOpen?: (id: string) => void
}) {
  const { colors } = useTheme()
  const scale = useTextScale()
  const lineH = Math.round(16 * Math.min(scale, 1.6))
  // The day open on the right page is the one the spread says is chosen.
  const selected = useSpreadSelected(day.id)
  const numeral = (
    <Text
      variant="caption2"
      color={day.kept ? 'ink' : 'inkSecondary'}
      align={day.today ? 'center' : undefined}
      style={{
        lineHeight: lineH,
        opacity: day.future ? 0.45 : day.kept || day.today ? 1 : 0.7,
        fontWeight: day.today ? '600' : undefined,
      }}
    >
      {String(day.d)}
    </Text>
  )
  // Wide enough for two digits with air around them; the ring stands out of the numeral's line
  // by the same amount above and below.
  const ring = lineH + 6
  const ringOut = (ring - lineH) / 2
  const ringed = (color: string, width: number, inner: ReactNode) => (
    <View
      style={{
        width: ring,
        height: ring,
        borderRadius: ring / 2,
        borderWidth: width,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {inner}
    </View>
  )
  const today = day.today ? ringed(colors.gold, 1, numeral) : numeral
  const date =
    selected && day.today ? (
      // The ink ring around today's gold one, a ring's width apart.
      <View
        style={{
          marginTop: -ringOut - selectedRing * 2,
          marginLeft: -ringOut - selectedRing * 2,
          padding: selectedRing,
          borderRadius: ring / 2 + selectedRing * 2,
          borderWidth: selectedRing,
          borderColor: colors.ink,
        }}
      >
        {today}
      </View>
    ) : selected ? (
      <View style={{ marginTop: -ringOut, marginLeft: -ringOut }}>
        {ringed(colors.ink, selectedRing, numeral)}
      </View>
    ) : day.today ? (
      <View style={{ marginTop: -ringOut, marginLeft: -ringOut }}>{today}</View>
    ) : (
      <View style={{ paddingLeft: 1 }}>{numeral}</View>
    )
  const body = (
    <View style={{ width: size, gap: 4 }}>
      <View style={{ height: lineH, flexDirection: 'row' }}>{date}</View>
      {day.thumb ? (
        <ItemThumb t={day.thumb} size={size} />
      ) : (
        <View style={{ width: size, height: size }} />
      )}
    </View>
  )
  if (!day.kept)
    return (
      <View accessible accessibilityLabel={day.a11yLabel}>
        {body}
      </View>
    )
  return (
    <PressableScale
      onPress={() => onOpen?.(day.id)}
      accessibilityRole="button"
      accessibilityLabel={day.a11yLabel}
      {...selectedA11y(selected)}
      accessibilityHint="その日の記録を開きます"
      scaleTo={0.94}
    >
      {body}
    </PressableScale>
  )
}

/** The largest text size: the month as a list of the days with records. */
function DayList({
  month,
  onOpenDay,
}: {
  readonly month: MonthVM
  readonly onOpenDay?: (id: string) => void
}) {
  const s = useSpace()
  const days = [...month.days].filter((d) => d.kept).reverse()
  if (days.length === 0) return null
  return (
    <View style={{ gap: s('space5') }}>
      {days.map((d, i) => (
        <FadeIn key={d.id} index={i}>
          <Pressable
            onPress={() => onOpenDay?.(d.id)}
            accessibilityRole="button"
            accessibilityLabel={d.a11yLabel}
            style={{
              flexDirection: 'row',
              gap: s('space3'),
              alignItems: 'flex-start',
            }}
          >
            {d.thumb ? <ItemThumb t={d.thumb} size={80} /> : null}
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="title">{d.heading}</Text>
              <Text variant="footnote" color="inkSecondary">
                {d.heading === '今日' || d.heading === '昨日'
                  ? d.note
                  : d.weekday}
              </Text>
            </View>
          </Pressable>
        </FadeIn>
      ))}
    </View>
  )
}

/**
 * A quiet sentence under a month with no records among months that have some. A month that is
 * still filling, or a calendar with no records yet, says nothing: its dates already show where
 * the days will go.
 */
function MonthGuide({
  month,
  empty,
}: {
  readonly month: MonthVM
  readonly empty: boolean
}) {
  const s = useSpace()
  if (empty || month.recordDays > 0) return null
  const text = 'この月に記録した日は、ありません。'
  return (
    <Text
      variant="footnote"
      color="inkSecondary"
      style={{ marginTop: s('space6') }}
    >
      {text}
    </Text>
  )
}
