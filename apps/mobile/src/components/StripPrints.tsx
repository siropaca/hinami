import { place, quietMotion, stampSize } from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, View } from 'react-native'
import type { ThumbVM } from '../screens/types'
import { useTheme } from '../theme/theme'
import { Press } from './Motion'
import { Thumb } from './Photo'
import { Slip } from './Slip'
import { DateStamp } from './Stamp'
import { setStripPrintView } from './stripAnchor'

/** Size of a print inside the strip (the camera's shot lands at exactly this size). */
export const stripPrintSize = 30

/** Gap between the prints of the strip. */
const printGap = 3

/** Gap between the prints and the date stamp pressed beside them. */
const stampGap = 8

/** The stamp is pressed this long after the print has landed. */
const stampAfterMs = 80

/**
 * Width the prints take at the head of the strip, so the strip can tell what fits beside them.
 * @param prints - Prints shown.
 * @param stamped - The date stamp is pressed beside them (after a keep).
 * @returns Points.
 */
export function stripPrintsWidth(prints: number, stamped: boolean): number {
  const row = prints > 0 ? prints * (stripPrintSize + printGap) - printGap : 0
  if (!stamped) return row
  return row + (prints > 0 ? stampGap : 0) + stampSize.stampStrip
}

/** Props of StripPrints. */
export interface StripPrintsProps {
  /** Newest first. After a keep, the first is the print that has just landed. */
  readonly prints: readonly ThumbVM[]
  /** How many fit: 2 above the tab bar, 1 inline in the shrunk tab bar. */
  readonly visible: number
  /**
   * After a keep: the earlier prints shift aside, and the ink date stamp is pressed beside the
   * new print. `trigger` replays it (a new keep); `onTouch` fires when the stamp touches the
   * paper, which is where the light haptic belongs.
   */
  readonly kept?: {
    readonly date: string
    readonly trigger: string
    readonly onTouch?: () => void
  }
  /**
   * This copy is the strip in view: the camera measures its first print to fly the shot onto it.
   * (iOS draws two copies of the bottom accessory; only the shown one should measure.)
   */
  readonly anchor?: boolean
}

/**
 * A print of a thumbnail at strip size.
 * @returns Photo or slip.
 */
function Print({ t }: { readonly t: ThumbVM }) {
  if (t.photo)
    return <Thumb photo={t.photo} size={stripPrintSize} crop={t.crop} />
  return <Slip name={t.name ?? ''} size={stripPrintSize} group={t.kindGroup} />
}

/**
 * The prints at the head of いまの食事の帯. At rest they sit side by side. After a keep the
 * camera's shot lands as the first print (a square print, the same size), the earlier prints
 * shift one place aside (the one that no longer fits slips out), and ~80ms later the ink date
 * stamp is pressed beside them with the shared stamp press. Reduce Motion fades instead.
 */
export function StripPrints({
  prints,
  visible,
  kept,
  anchor,
}: StripPrintsProps) {
  const { reduceMotion } = useTheme()
  const step = stripPrintSize + printGap
  const shift = useRef(new Animated.Value(kept ? 0 : 1)).current
  const [stamped, setStamped] = useState(false)
  const trigger = kept?.trigger
  useEffect(() => {
    if (trigger === undefined) return
    setStamped(false)
    shift.setValue(0)
    Animated.timing(shift, {
      toValue: 1,
      duration: reduceMotion ? 0 : quietMotion.slideMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
    const t = setTimeout(() => setStamped(true), stampAfterMs)
    return () => clearTimeout(t)
  }, [trigger, reduceMotion, shift])

  const shown = prints.slice(0, Math.max(visible, 1))
  // After a keep, the print pushed past the last place slips out while the others shift.
  const leaving = kept ? prints[shown.length] : undefined
  const from = reduceMotion ? 0 : -step
  const shifted = shift.interpolate({
    inputRange: [0, 1],
    outputRange: [from, 0],
  })
  const landed = {
    opacity: shift.interpolate({
      inputRange: [0, 0.4, 1],
      outputRange: [0, 1, 1],
    }),
    transform: [
      {
        scale: shift.interpolate({
          inputRange: [0, 1],
          outputRange: [reduceMotion ? 1 : place.fromScale, 1],
        }),
      },
    ],
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: stampGap }}>
      {/* No prints (a meal photo, a batch): no empty box either, or the row gap would push
          the date stamp away from the strip's left edge. */}
      {shown.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            gap: printGap,
            width: Math.max(0, shown.length * step - printGap),
          }}
        >
          {shown.map((t, i) => (
            <Animated.View
              key={t.itemId}
              ref={i === 0 && anchor ? setStripPrintView : undefined}
              style={
                !kept
                  ? undefined
                  : i === 0
                    ? landed
                    : { transform: [{ translateX: shifted }] }
              }
            >
              <Print t={t} />
            </Animated.View>
          ))}
          {leaving ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: (shown.length - 1) * step,
                opacity: shift.interpolate({
                  inputRange: [0, 0.45],
                  outputRange: [1, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    translateX: shift.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, reduceMotion ? 0 : step / 2],
                    }),
                  },
                ],
              }}
            >
              <Print t={leaving} />
            </Animated.View>
          ) : null}
        </View>
      ) : null}
      {kept ? (
        <View style={{ width: stampSize.stampStrip }}>
          {stamped ? (
            <Press trigger={kept.trigger} weight="ink" onTouch={kept.onTouch}>
              <DateStamp size={stampSize.stampStrip} date={kept.date} />
            </Press>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
