import { useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Pressable,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { TextLink } from '../../components/Controls'
import { FocusMark, useJumpToSpot } from '../../components/FocusSpot'
import { FadeIn } from '../../components/Motion'
import { NavBar, useTitleUnderRow } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { OriginalPhoto } from '../../components/Photo'
import {
  Rule,
  Screen,
  useContentWidth,
  useScreenWidth,
} from '../../components/Screen'
import { Slip } from '../../components/Slip'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import { MessageField, ReactionSeal } from './parts'
import { quickReactions, type ReactionStamp } from './reactions'
import { StampBurst, type StampBurstSignal } from './StampBurst'
import type { FriendMealVM } from './types'

/** Props of FriendMealScreen. */
export interface FriendMealScreenProps {
  readonly vm: FriendMealVM
  /** Opened at this print (pressed in the feed): scrolled to it, with a gold mark. */
  readonly focusKey?: string
  readonly onBack?: () => void
  /** … : 通報. */
  readonly onMore?: () => void
  readonly onStamp?: (stamp: ReactionStamp) => void
  /** ほかのスタンプ: every other emoji, in a sheet. */
  readonly onMoreStamps?: () => void
  /** The sent seal touches the paper (the route plays a light haptic). */
  readonly onStampTouch?: () => void
  readonly onMessage?: (text: string) => void
  /** Opens the thread with this friend. */
  readonly onThread?: () => void
  /** The stamp just sent: many of it rise up the screen. */
  readonly burst?: StampBurstSignal
  /** Draw the burst still at this moment (the gallery). */
  readonly burstStill?: number
}

/**
 * 友だちの食事: who and when, then each item's photo in the ratio it was taken with its memo.
 * Never the feeling, the rank, the kind or the place (asking "where?" happens in the thread).
 * At the foot, for the friend: stamps and messages, as many as one likes, seen only by the two.
 */
export function FriendMealScreen({
  vm,
  focusKey,
  onBack,
  onMore,
  onStamp,
  onMoreStamps,
  onStampTouch,
  onMessage,
  onThread,
  burst,
  burstStill,
}: FriendMealScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  const scale = useTextScale()
  // The four offered first fill a row (two at the largest text). They never change.
  const columns = scale >= 1.6 ? 2 : 4
  const columnGap = s('space2')
  const cell = Math.floor((width - columnGap * (columns - 1)) / columns)
  // How many times each was pressed while the screen is open: each press is pressed once on
  // the paper and lifts again. What was sent is not kept here; it flows into the thread.
  const [pressCounts, setPressCounts] = useState<
    Readonly<Record<string, number>>
  >({})
  const scroll = useRef<ScrollViewInstance>(null)
  const listY = useRef<number | undefined>(undefined)
  const printY = useRef<number | undefined>(undefined)
  // The first print already shows under the heading: only later prints need the scroll.
  const jumpTo = useJumpToSpot(
    scroll,
    focusKey !== vm.prints[0]?.key ? focusKey : undefined,
  )
  /**
   * Where the focused print starts on the page, once it is known.
   * @returns Its y, or undefined.
   */
  function focusY(): number | undefined {
    if (listY.current === undefined || printY.current === undefined)
      return undefined
    return listY.current + printY.current
  }
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        onMore={onMore}
        scrolledTitle={{ text: vm.name, shown: pageTitle.under }}
      />
      <Screen
        ref={scroll}
        bar
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        onScroll={pageTitle.onScroll}
      >
        <View
          onLayout={pageTitle.onWrapperLayout('head')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <PersonMark size={Math.round(40 * Math.min(scale, 1.4))} />
          <View
            onLayout={pageTitle.onWrapperLayout('words')}
            style={{ flex: 1 }}
          >
            <Text variant="footnote" color="inkSecondary">
              {vm.when}
            </Text>
            <Text
              variant="title"
              accessibilityRole="header"
              onLayout={pageTitle.onTitleLayout}
            >
              {vm.name}
            </Text>
          </View>
        </View>

        <View
          style={{ marginTop: s('space6'), gap: s('space8') }}
          onLayout={(e) => {
            listY.current = e.nativeEvent.layout.y
            jumpTo(focusY())
          }}
        >
          {vm.prints.map((p, i) => (
            <View
              key={p.key}
              onLayout={
                p.key === focusKey
                  ? (e) => {
                      printY.current = e.nativeEvent.layout.y
                      jumpTo(focusY())
                    }
                  : undefined
              }
            >
              <FadeIn index={i} style={{ gap: s('space3') }}>
                {p.key === focusKey ? <FocusMark /> : null}
                {p.photo ? (
                  <OriginalPhoto
                    photo={p.photo}
                    width={width}
                    maxHeight={screen * 1.25}
                  />
                ) : (
                  <Slip
                    name={p.name ?? ''}
                    size={width}
                    group={p.thumb.kindGroup}
                  />
                )}
                {p.name || p.memo ? (
                  <View style={{ gap: s('space1') }}>
                    {p.name ? <Text variant="heading">{p.name}</Text> : null}
                    {p.memo ? <Text variant="subhead">{p.memo}</Text> : null}
                  </View>
                ) : (
                  <Text variant="footnote" color="inkSecondary">
                    メモはありません
                  </Text>
                )}
              </FadeIn>
            </View>
          ))}
        </View>

        {/* A rule between sections has the same space above and below (space6 on a page). */}
        <View style={{ marginTop: s('space6') }}>
          <Rule style={{ marginBottom: s('space6') }} />
          <Text variant="footnote" color="inkSecondary">
            スタンプとメッセージは、あなたと友だちにだけ見えます。
          </Text>
          <View
            style={{
              marginTop: s('space4'),
              flexDirection: 'row',
              flexWrap: 'wrap',
              columnGap,
              rowGap: s('space5'),
            }}
          >
            {quickReactions.map((r) => (
              <Pressable
                key={r.key}
                onPress={() => {
                  setPressCounts((c) => ({
                    ...c,
                    [r.key]: (c[r.key] ?? 0) + 1,
                  }))
                  onStamp?.(r.key)
                  AccessibilityInfo.announceForAccessibility(
                    `「${r.label}」を送りました`,
                  )
                }}
                accessibilityRole="button"
                accessibilityLabel={`スタンプ「${r.label}」を送る`}
                style={({ pressed }) => ({
                  width: cell,
                  alignItems: 'center',
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <ReactionSeal
                  stamp={r.key}
                  size={60}
                  pressCount={pressCounts[r.key] ?? 0}
                  onTouch={onStampTouch}
                />
              </Pressable>
            ))}
          </View>
          {/* Every other emoji opens in a sheet. */}
          <TextLink
            onPress={onMoreStamps}
            style={{ alignSelf: 'flex-end', marginTop: s('space4') }}
          >
            ほかのスタンプ
          </TextLink>
          <View style={{ marginTop: s('space6'), gap: s('space3') }}>
            <MessageField placeholder="メッセージを送る" onSend={onMessage} />
            {vm.sent ? (
              <TextLink onPress={onThread} style={{ alignSelf: 'flex-end' }}>
                やりとりを見る
              </TextLink>
            ) : null}
          </View>
        </View>
      </Screen>
      <StampBurst burst={burst} still={burstStill} />
    </View>
  )
}
