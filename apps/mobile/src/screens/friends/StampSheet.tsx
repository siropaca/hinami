import { press } from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text as RNText,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { Press } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import {
  FieldHint,
  GroupLabel,
  SheetHeading,
  SheetSearchField,
} from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SealInk } from './parts'
import {
  type ReactionDef,
  type ReactionStamp,
  reactionGroups,
  searchReactions,
} from './reactions'

/** Props of StampSheet. */
export interface StampSheetProps {
  /**
   * Sends the stamp chosen (one tap sends it, as the four in the row do). Called once its seal
   * has been pressed on the emoji, so the press is seen before the sheet goes down.
   */
  readonly onPick?: (stamp: ReactionStamp) => void
  /** The seal touches the paper (the route plays a light haptic). */
  readonly onStampTouch?: () => void
  readonly onClose?: () => void
  /** Start with words in the search field (the gallery). */
  readonly initialQuery?: string
}

/** Side padding of the sheet. */
const pad = 20

/** While a tab scrolls the list, the list does not move the tab (ms). */
const tabJumpMs = 450

/**
 * ほかのスタンプ: every basic emoji, as the OS keyboard and other social apps offer them. A
 * search by name, a tab per group that jumps to it (and follows the scroll), and the groups in a
 * grid. One tap presses the seal on the emoji and sends it, then the sheet goes down.
 */
export function StampSheet({
  onPick,
  onStampTouch,
  onClose,
  initialQuery,
}: StampSheetProps) {
  const s = useSpace()
  const scale = useTextScale()
  const { colors, reduceMotion } = useTheme()
  const [query, setQuery] = useState(initialQuery ?? '')
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState(reactionGroups[0]?.key ?? '')
  const scroll = useRef<ScrollViewInstance>(null)
  const tops = useRef(new Map<string, number>())
  const jumpedAt = useRef(0)
  // The emoji being sent: its seal is pressed on it, then the sheet goes down.
  const [sending, setSending] = useState<ReactionStamp | undefined>(undefined)
  const [touched, setTouched] = useState(false)
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(leaving.current), [])
  const searching = query.trim().length > 0
  const found = searching ? searchReactions(query) : []
  // Eight across, as the OS keyboard; six with large text.
  const columns = scale >= 1.3 ? 6 : 8
  const cell = Math.floor((width - pad * 2) / columns)
  const glyph = Math.round(cell * 0.6)

  /**
   * Jumps to a group.
   * @param key - The group.
   */
  function jump(key: string) {
    setActive(key)
    jumpedAt.current = Date.now()
    scroll.current?.scrollTo({
      y: tops.current.get(key) ?? 0,
      animated: !reduceMotion,
    })
  }

  /**
   * Follows the scroll with the tabs: the group whose label has passed the top is the one shown.
   * @param e - The scroll event.
   */
  function follow(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (searching || Date.now() - jumpedAt.current < tabJumpMs) return
    const y = e.nativeEvent.contentOffset.y + 4
    let current = reactionGroups[0]?.key ?? ''
    for (const g of reactionGroups) {
      if ((tops.current.get(g.key) ?? 0) <= y) current = g.key
    }
    if (current !== active) setActive(current)
  }

  /**
   * Starts sending: the seal is pressed on the emoji (the other emoji wait).
   * @param d - The emoji chosen.
   */
  function choose(d: ReactionDef) {
    if (sending) return
    setTouched(false)
    setSending(d.key)
    AccessibilityInfo.announceForAccessibility(`「${d.label}」を送りました`)
  }

  /** The seal touched the paper: after a short hold, send and let the sheet go down. */
  function touch() {
    const stamp = sending
    setTouched(true)
    onStampTouch?.()
    leaving.current = setTimeout(() => {
      if (stamp) onPick?.(stamp)
    }, press.spreadMs + press.sheetHoldMs)
  }

  /**
   * The stamps of a group or of the search, in a grid.
   * @param stamps - What to lay out.
   * @returns The grid.
   */
  function grid(stamps: readonly ReactionDef[]) {
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {stamps.map((d) => {
          const chosen = sending === d.key
          return (
            <Pressable
              key={d.key}
              onPress={() => choose(d)}
              accessibilityRole="button"
              accessibilityLabel={`スタンプ「${d.label}」を送る`}
              style={({ pressed }) => ({
                width: cell,
                height: cell,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 12,
                backgroundColor:
                  pressed && !sending ? colors.surface : 'transparent',
              })}
            >
              {chosen && touched ? null : (
                <RNText
                  allowFontScaling={false}
                  style={{
                    fontSize: glyph,
                    lineHeight: Math.round(glyph * 1.2),
                    textAlign: 'center',
                  }}
                >
                  {d.key}
                </RNText>
              )}
              {chosen ? (
                <Press
                  trigger={d.key}
                  weight="ink"
                  onTouch={touch}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                  }}
                >
                  <SealInk stamp={d.key} d={cell - 2} glyph={glyph} />
                </Press>
              ) : null}
            </Pressable>
          )
        })}
      </View>
    )
  }

  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={{ paddingHorizontal: pad }}>
        <SheetHeading
          title="スタンプを選ぶ"
          note="選ぶと、そのまま送られます。"
          onClose={onClose}
        />
        <View style={{ marginTop: s('space4') }}>
          <SheetSearchField
            value={query}
            onChangeText={setQuery}
            placeholder="スタンプを探す"
          />
          {searching ? null : (
            <FieldHint text="ラーメンや拍手のような、名前で探せます。" />
          )}
        </View>
        {searching ? null : (
          <View
            accessibilityRole="tablist"
            style={{ flexDirection: 'row', marginTop: s('space3') }}
          >
            {reactionGroups.map((g) => {
              const on = g.key === active
              return (
                <Pressable
                  key={g.key}
                  onPress={() => jump(g.key)}
                  accessibilityRole="tab"
                  accessibilityLabel={g.title}
                  accessibilityState={{ selected: on }}
                  style={{ flex: 1, height: 44, alignItems: 'center' }}
                >
                  <RNText
                    allowFontScaling={false}
                    style={{
                      fontSize: 20,
                      lineHeight: 34,
                      opacity: on ? 1 : 0.4,
                    }}
                  >
                    {g.icon}
                  </RNText>
                  <View
                    style={{
                      width: 18,
                      height: 2,
                      borderRadius: 1,
                      marginTop: 4,
                      backgroundColor: on ? colors.ink : 'transparent',
                    }}
                  />
                </Pressable>
              )
            })}
          </View>
        )}
      </View>
      <Rule style={{ marginTop: searching ? s('space4') : 0 }} />
      {width > 0 ? (
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: pad,
            paddingBottom: s('space10'),
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={follow}
          scrollEventThrottle={32}
        >
          {searching ? (
            found.length > 0 ? (
              <View style={{ paddingTop: s('space3') }}>{grid(found)}</View>
            ) : (
              <Text
                variant="subhead"
                color="inkSecondary"
                style={{ marginTop: s('space5') }}
              >
                {`「${query.trim()}」に合う絵文字は、見つかりませんでした。`}
              </Text>
            )
          ) : (
            reactionGroups.map((g) => (
              <View
                key={g.key}
                onLayout={(e) =>
                  tops.current.set(g.key, e.nativeEvent.layout.y)
                }
              >
                <GroupLabel title={g.title} />
                {grid(g.stamps)}
              </View>
            ))
          )}
        </ScrollView>
      ) : null}
    </View>
  )
}
