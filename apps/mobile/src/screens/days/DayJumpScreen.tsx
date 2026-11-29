import { screenMargin } from '@hinami/design'
import { useEffect, useRef } from 'react'
import {
  Animated,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TopEdge } from '../../components/Screen'
import { chromeBottomSpace } from '../../components/TabBarStandIn'
import { useSpace, useTheme } from '../../theme/theme'
import {
  CardSlot,
  DaySection,
  DaysHeader,
  type DaysScreenProps,
  TopCard,
} from '../DaysScreen'

/** Props of DayJumpScreen. */
export interface DayJumpScreenProps extends DaysScreenProps {
  /** The day chosen on 暦 ("2026-11-22"). */
  readonly focusDayId: string
}

/**
 * The 日 view opened at a day chosen on 暦: the same page as 日々 (日), already scrolled to that
 * day's heading, with a short gold mark beside it that fades (history.md: 日付をタップすると、日の
 * 見方に切り替わり、その日の見出しへ移る). Newer days stay above, so nothing is cut off.
 * TODO(shared): fold `focusDayId` into DaysScreen and drop this copy of its layout.
 */
export function DayJumpScreen(props: DayJumpScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const scroll = useRef<ScrollViewInstance>(null)
  const listY = useRef<number | undefined>(undefined)
  const dayY = useRef<number | undefined>(undefined)
  const done = useRef(false)
  const { vm, focusDayId } = props
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new day means a new jump
  useEffect(() => {
    done.current = false
    tryJump()
  }, [focusDayId])
  /** Scrolls once both positions are known. */
  function tryJump() {
    if (done.current) return
    if (listY.current === undefined || dayY.current === undefined) return
    done.current = true
    scroll.current?.scrollTo({
      y: Math.max(0, listY.current + dayY.current - insets.top - s('space4')),
      animated: false,
    })
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingHorizontal: screenMargin,
          paddingBottom: chromeBottomSpace(insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
      >
        <DaysHeader
          view="day"
          onView={props.onView}
          onSettings={props.onSettings}
        />
        <View style={{ height: s('space4') }} />
        <CardSlot
          card={vm.card}
          render={(card) => (
            <View style={{ paddingBottom: s('space8') }}>
              <TopCard
                key={card.id}
                card={card}
                onFeeling={props.onFeeling}
                onOpen={props.onOpen}
                onClose={props.onClose}
              />
            </View>
          )}
        />
        <View
          style={{ gap: s('space10') }}
          onLayout={(e) => {
            listY.current = e.nativeEvent.layout.y
            tryJump()
          }}
        >
          {vm.days.map((d) => (
            <View
              key={d.id}
              onLayout={
                d.id === focusDayId
                  ? (e) => {
                      dayY.current = e.nativeEvent.layout.y
                      tryJump()
                    }
                  : undefined
              }
            >
              {d.id === focusDayId ? <FocusMark /> : null}
              <DaySection
                day={d}
                onOpenMeal={props.onOpenMeal}
                onChooseShop={props.onChooseShop}
              />
            </View>
          ))}
        </View>
      </ScrollView>
      <TopEdge height={insets.top + 10} />
    </View>
  )
}

/**
 * A short gold line in the margin beside the chosen day's heading. Gold is the color of what was
 * chosen; it fades after a moment so the page returns to plain paper.
 */
function FocusMark() {
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const v = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 0,
      delay: 1800,
      duration: reduceMotion ? 0 : 700,
      useNativeDriver: true,
    }).start()
  }, [v, reduceMotion])
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -11,
        top: s(6),
        width: 2,
        height: s('space5'),
        borderRadius: 1,
        backgroundColor: colors.gold,
        opacity: v,
      }}
    />
  )
}
