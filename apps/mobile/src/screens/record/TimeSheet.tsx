import { minuteOfDay } from '@hinami/domain'
import { useEffect, useRef, useState } from 'react'
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { SheetHeading } from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { CardFooter } from './parts'
import type { TimeSheetVM } from './types'

/** Props of TimeSheet. */
export interface TimeSheetProps {
  readonly vm: TimeSheetVM
  /** 完了: the hour and minute in the band. */
  readonly onDone?: (hour: number, minute: number) => void
}

/** Height of one row of the wheel at the standard text size (the OS wheel's row). */
const rowHeight = 34

/**
 * Rows seen at once: the chosen one in the band, two above it and two below; one above and one
 * below when the screen has no room for five.
 */
const fullRows = 5
const shortRows = 3

/** Width of one column of the wheel at the standard text size. */
const columnWidth = 72

/** The minutes of an hour, one by one as the OS wheel has them. */
const minutes: readonly number[] = Array.from({ length: 60 }, (_, i) => i)

/** How long the wheel rests before the row nearest the band is taken (web has no snap end). */
const settleMs = 120

/**
 * One column of the time wheel (a stand-in for the OS wheel): the values scroll through the band
 * and the row that stops in it is chosen. A value that cannot be chosen (later than now) is drawn
 * faintly, and the wheel goes back to the last one that can.
 * @returns Column.
 */
function WheelColumn({
  values,
  value,
  label,
  format,
  late,
  rows,
  onChange,
}: {
  readonly values: readonly number[]
  readonly value: number
  /** Read aloud: 時, 分. */
  readonly label: string
  readonly format: (v: number) => string
  /** Whether a value is later than can be chosen. */
  readonly late: (v: number) => boolean
  /** Rows seen at once (odd: the band is the middle one). */
  readonly rows: number
  readonly onChange: (v: number) => void
}) {
  const scale = useTextScale()
  const h = Math.round(rowHeight * Math.max(1, scale))
  const ref = useRef<ScrollViewInstance>(null)
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const index = Math.max(0, values.indexOf(value))

  // Brings the chosen value into the band: on opening, and when the other column moves it.
  useEffect(() => {
    ref.current?.scrollTo({ y: index * h, animated: false })
  }, [index, h])
  useEffect(() => () => clearTimeout(settle.current), [])

  /**
   * Takes the value at a row (the last one that can be chosen, when it is later), and lays it in
   * the band.
   * @param i - Row index.
   */
  function choose(i: number) {
    let j = Math.min(Math.max(i, 0), values.length - 1)
    while (j > 0 && late(values[j] ?? 0)) j--
    ref.current?.scrollTo({ y: j * h, animated: true })
    const v = values[j]
    if (v !== undefined && v !== value) onChange(v)
  }

  return (
    <ScrollView
      ref={ref}
      style={{ height: h * rows, width: columnWidth * scale }}
      contentContainerStyle={{ paddingVertical: (h * (rows - 1)) / 2 }}
      showsVerticalScrollIndicator={false}
      snapToInterval={h}
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={(e) => {
        const y = e.nativeEvent.contentOffset.y
        clearTimeout(settle.current)
        settle.current = setTimeout(() => choose(Math.round(y / h)), settleMs)
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        choose(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))
      }
    >
      {values.map((v, i) => (
        <Pressable
          key={v}
          onPress={() => choose(i)}
          importantForAccessibility="no"
          style={{ height: h, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            variant="body"
            color={
              late(v) ? 'inkPlaceholder' : i === index ? 'ink' : 'inkSecondary'
            }
            style={{
              fontSize: 22 * scale,
              lineHeight: h,
              fontVariant: ['tabular-nums'],
            }}
          >
            {format(v)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}

/**
 * The time sheet, opened from 時刻 on the confirm card of a kept item (the record form does not
 * ask the time). The OS time wheel over the item's day: the hours run from 5 to 4 as the day
 * does, and on today nothing later than now can be chosen. 完了 sets the time; the item moves to
 * the meal of that time and place, as meals are grouped by them. Production: the OS date picker
 * (wheel style, hour and minute, limited to the day and to now).
 */
export function TimeSheet({ vm, onDone }: TimeSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const h = Math.round(rowHeight * Math.max(1, scale))
  const [hour, setHour] = useState(vm.hour)
  const [minute, setMinute] = useState(vm.minute)
  const [room, setRoom] = useState(0)
  const rows = room >= h * fullRows + s('space4') * 2 ? fullRows : shortRows
  const latest = vm.latest
    ? minuteOfDay(vm.latest.hour, vm.latest.minute)
    : Number.POSITIVE_INFINITY
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 20 }}>
        <SheetHeading
          title="何時に口にしましたか？"
          note={`${vm.day}の中で選べます。`}
        />
      </View>
      <View
        onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
        // The sheet fits its contents: the wheel asks for five rows, and gives way to three when
        // the sheet stops under the status bar (a short screen, larger text).
        style={{
          height: h * fullRows + s('space4') * 2,
          minHeight: h * shortRows,
          flexShrink: 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ flexDirection: 'row' }}>
          {/* The band the chosen row stops in, as the OS wheel draws it. */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -8,
              right: -8,
              top: (h * (rows - 1)) / 2,
              height: h,
              borderRadius: 8,
              backgroundColor: colors.surface,
            }}
          />
          <WheelColumn
            values={vm.hours}
            value={hour}
            label="時"
            format={String}
            late={(v) => minuteOfDay(v, 0) > latest}
            rows={rows}
            onChange={(v) => {
              setHour(v)
              // The minute follows when it would be later than now in the hour chosen.
              if (minuteOfDay(v, minute) > latest && vm.latest)
                setMinute(vm.latest.minute)
            }}
          />
          <WheelColumn
            values={minutes}
            value={minute}
            label="分"
            format={(v) => String(v).padStart(2, '0')}
            late={(v) => minuteOfDay(hour, v) > latest}
            rows={rows}
            onChange={setMinute}
          />
        </View>
      </View>
      <CardFooter label="完了" onPress={() => onDone?.(hour, minute)} />
    </View>
  )
}
