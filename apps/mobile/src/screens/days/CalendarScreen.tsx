import { quietMotion, radius } from '@hinami/design'
import { useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, PanResponder, Pressable, View } from 'react-native'
import { GlassIconButton } from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn, PressableScale } from '../../components/Motion'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { DaysHeader, type DaysView } from '../DaysScreen'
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
 * 日々, the 暦 view: a month at a time, turned like a wall calendar. Each day shows its one
 * print; the album of the season that has just ended waits at the head of the month where the
 * seasons change. At the largest text size the month becomes a list of days.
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
  return (
    <Screen>
      <DaysHeader view="calendar" onView={onView} onSettings={onSettings} />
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

/** The month numeral in Cormorant, 月 in small mincho, the year, and the turning buttons. */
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
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <View style={{ gap: s('space1') }}>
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
            style={{ marginLeft: 3, marginRight: s('space3') }}
          >
            月
          </Text>
          <Text variant="footnote" color="inkSecondary">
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
              label={`前の月 (${month.m === 1 ? 12 : month.m - 1}月)`}
            />
            <TurnButton
              dir="newer"
              onPress={onNewer}
              label={`次の月 (${month.m === 12 ? 1 : month.m + 1}月)`}
            />
          </View>
        ) : null}
      </View>
      {month.summary ? (
        <Text
          variant="footnote"
          color="inkSecondary"
          style={stacked ? undefined : { marginTop: -2 }}
        >
          {month.summary}
        </Text>
      ) : null}
    </View>
  )
}

/** A round glass button that turns the month (kept in place, faded when there is no month that way). */
function TurnButton({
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

/** One day: its date (and count from two records), then its print or an empty slot. */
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
  const date = day.today ? (
    <View
      style={{
        minWidth: lineH + 2,
        height: lineH,
        paddingHorizontal: 4,
        borderRadius: lineH / 2,
        backgroundColor: colors.gold,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="caption2"
        color="onGold"
        style={{ fontWeight: '600', lineHeight: lineH }}
      >
        {String(day.d)}
      </Text>
    </View>
  ) : (
    <Text
      variant="caption2"
      color={day.count > 0 ? 'ink' : 'inkSecondary'}
      style={{
        lineHeight: lineH,
        opacity: day.future ? 0.45 : 1,
        paddingLeft: 1,
      }}
    >
      {String(day.d)}
    </Text>
  )
  const slot = day.thumb ? (
    <ItemThumb t={day.thumb} size={size} />
  ) : day.future ? (
    <View style={{ width: size, height: size }} />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.radiusPhoto,
        borderWidth: 1,
        borderColor: colors.rule,
        borderStyle: day.today ? 'dashed' : 'solid',
        opacity: day.today ? 1 : 0.38,
      }}
    />
  )
  // From the larger text sizes the count goes on its own line (every cell keeps the line, so
  // the prints of a week stay level).
  const stacked = scale >= 1.3
  const count =
    day.count >= 2 ? (
      <Text
        variant="caption2"
        color="inkSecondary"
        numberOfLines={1}
        style={{ lineHeight: lineH }}
      >
        {`${day.count} 件`}
      </Text>
    ) : null
  const body = (
    <View style={{ width: size, gap: 3 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: lineH,
        }}
      >
        {date}
        {stacked ? null : count}
      </View>
      {stacked ? <View style={{ height: lineH }}>{count}</View> : null}
      {slot}
    </View>
  )
  if (day.count === 0)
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
  const days = [...month.days].filter((d) => d.count > 0).reverse()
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
                {[
                  d.heading === '今日' || d.heading === '昨日'
                    ? d.note
                    : d.weekday,
                  `${d.count} 件`,
                ].join(' · ')}
              </Text>
            </View>
          </Pressable>
        </FadeIn>
      ))}
    </View>
  )
}

/** A quiet sentence under a month that is still filling (or a calendar with no records). */
function MonthGuide({
  month,
  empty,
}: {
  readonly month: MonthVM
  readonly empty: boolean
}) {
  const s = useSpace()
  const text = empty
    ? 'ここに、残した日の一枚が並びます。下の金の丸を押して、最初の一品を残してみてください。'
    : month.isCurrent && month.recordDays <= 3
      ? '残した日には、その日の一枚が並んでいきます。月の終わりには、ひと月が一枚の頁になります。'
      : month.recordDays === 0
        ? 'この月に残した日は、ありません。'
        : undefined
  if (!text) return null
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
