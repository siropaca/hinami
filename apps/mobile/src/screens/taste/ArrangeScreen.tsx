import { phraseBreak, quietMotion, textStyles } from '@hinami/design'
import { useRef, useState } from 'react'
import {
  type AccessibilityActionEvent,
  Animated,
  PanResponder,
  type PanResponderInstance,
  View,
} from 'react-native'
import { GlassIconButton, TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { ArrangeRowVM } from './types'

/**
 * Moves one entry of a list.
 * @param list - The list.
 * @param from - Index to take.
 * @param to - Index to put it at.
 * @returns A new list.
 */
function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const [it] = next.splice(from, 1)
  if (it !== undefined) next.splice(to, 0, it)
  return next
}

/** A drag in progress. */
interface Drag {
  readonly id: string
  readonly from: number
  readonly to: number
  readonly dy: number
}

/**
 * Finds where a dragged row lands, from the heights of the rows.
 * @param heights - Height of each row, in order.
 * @param from - Index of the dragged row.
 * @param dy - How far it moved.
 * @returns The index it would take.
 */
function landingIndex(
  heights: readonly number[],
  from: number,
  dy: number,
): number {
  let top = 0
  for (let i = 0; i < from; i++) top += heights[i] ?? 0
  const center = top + (heights[from] ?? 0) / 2 + dy
  let acc = 0
  for (let i = 0; i < heights.length; i++) {
    acc += heights[i] ?? 0
    if (center < acc) return i
  }
  return heights.length - 1
}

/** One page in the list, with the handle to drag it. */
function ArrangeRow({
  row,
  offset,
  lifted,
  pan,
  onLayout,
  onAction,
}: {
  readonly row: ArrangeRowVM
  readonly offset: number
  readonly lifted: boolean
  readonly pan: PanResponderInstance
  readonly onLayout: (h: number) => void
  readonly onAction: (e: AccessibilityActionEvent) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Animated.View
      onLayout={(e) => onLayout(e.nativeEvent.layout.height)}
      accessible
      accessibilityLabel={`${row.name}のページ、${row.note}`}
      accessibilityHint="上下にスワイプして、並びを動かせます"
      accessibilityActions={[
        { name: 'increment', label: '上へ' },
        { name: 'decrement', label: '下へ' },
      ]}
      onAccessibilityAction={onAction}
      style={{
        transform: [{ translateY: offset }, { scale: lifted ? 1.02 : 1 }],
        zIndex: lifted ? 2 : 1,
        backgroundColor: lifted ? colors.surface : colors.paper,
        borderRadius: 6,
        borderBottomWidth: lifted ? 0 : 1,
        borderBottomColor: colors.rule,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          paddingVertical: s('space3'),
          paddingLeft: lifted ? s('space2') : 0,
        }}
      >
        <ItemThumb t={row.thumb} size={46} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="name" selectable={false}>
            {row.name}
          </Text>
          <Text variant="caption" color="inkSecondary" selectable={false}>
            {row.note}
          </Text>
        </View>
        <View
          {...pan.panHandlers}
          style={{
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            name="sort"
            size={18}
            color={lifted ? 'gold' : 'inkSecondary'}
          />
        </View>
      </View>
    </Animated.View>
  )
}

/** Props of ArrangeScreen. */
export interface ArrangeScreenProps {
  readonly rows: readonly ArrangeRowVM[]
  /** The order of 好きが多い順, to go back to. */
  readonly likedOrder: readonly string[]
  readonly onDone?: (order: readonly string[]) => void
}

/**
 * 自分で並べる: the kind pages as a list; drag a page by its handle to move it. VoiceOver moves it
 * with the up and down actions. 完了 keeps the order and returns to 好み.
 */
export function ArrangeScreen({
  rows,
  likedOrder,
  onDone,
}: ArrangeScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  const byId = new Map(rows.map((r) => [r.kindId, r]))
  const [order, setOrder] = useState<readonly string[]>(() =>
    rows.map((r) => r.kindId),
  )
  const [drag, setDragState] = useState<Drag>()
  const dragRef = useRef<Drag | undefined>(undefined)
  const setDrag = (d: Drag | undefined) => {
    dragRef.current = d
    setDragState(d)
  }
  const [scrolls, setScrolls] = useState(true)
  const heights = useRef<Record<string, number>>({})
  const orderRef = useRef(order)
  orderRef.current = order
  const pans = useRef(new Map<string, PanResponderInstance>()).current
  const panOf = (id: string): PanResponderInstance => {
    const known = pans.get(id)
    if (known) return known
    const hs = () => orderRef.current.map((k) => heights.current[k] ?? 64)
    const pan = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        const from = orderRef.current.indexOf(id)
        setScrolls(false)
        setDrag({ id, from, to: from, dy: 0 })
      },
      onPanResponderMove: (_, g) => {
        const d = dragRef.current
        if (d) setDrag({ ...d, dy: g.dy, to: landingIndex(hs(), d.from, g.dy) })
      },
      onPanResponderRelease: () => {
        const d = dragRef.current
        if (d) setOrder(moveItem(orderRef.current, d.from, d.to))
        setDrag(undefined)
        setScrolls(true)
      },
      onPanResponderTerminate: () => {
        setDrag(undefined)
        setScrolls(true)
      },
    })
    pans.set(id, pan)
    return pan
  }
  const offsetOf = (id: string, index: number): number => {
    if (!drag) return 0
    if (id === drag.id) return drag.dy
    const h = heights.current[drag.id] ?? 64
    if (drag.from < index && index <= drag.to) return -h
    if (drag.to <= index && index < drag.from) return h
    return 0
  }
  const moveBy = (id: string, step: number) => {
    const from = order.indexOf(id)
    const to = Math.min(order.length - 1, Math.max(0, from + step))
    if (to !== from) setOrder(moveItem(order, from, to))
  }
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        right={
          <GlassIconButton
            icon="check"
            label="完了"
            onPress={() => onDone?.(order)}
          />
        }
      />
      <Screen
        withChrome={false}
        topSpace={navBarHeight + s('space2')}
        scrollEnabled={scrolls}
      >
        <Text variant="titleLarge" accessibilityRole="header">
          {phraseBreak(
            '自分で並べる',
            Math.floor(width / (textStyles.titleLarge.size * scale)),
          )}
        </Text>
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space2'), marginBottom: s('space5') }}
        >
          右端のつまみを押したまま動かすと、好みのページの並びを変えられます。
        </Text>
        <View>
          {order.map((id, i) => {
            const row = byId.get(id)
            if (!row) return null
            return (
              <FadeIn
                key={id}
                index={i}
                delay={quietMotion.staggerMs}
                style={{ zIndex: drag?.id === id ? 2 : 1 }}
              >
                <ArrangeRow
                  row={row}
                  offset={offsetOf(id, i)}
                  lifted={drag?.id === id}
                  pan={panOf(id)}
                  onLayout={(h) => {
                    heights.current[id] = h
                  }}
                  onAction={(e) =>
                    moveBy(
                      id,
                      e.nativeEvent.actionName === 'increment' ? -1 : 1,
                    )
                  }
                />
              </FadeIn>
            )
          })}
        </View>
        <View style={{ marginTop: s('space6'), alignItems: 'flex-start' }}>
          <TextLink
            onPress={() => setOrder(likedOrder.filter((id) => byId.has(id)))}
          >
            好きが多い順に戻す
          </TextLink>
        </View>
      </Screen>
    </View>
  )
}
