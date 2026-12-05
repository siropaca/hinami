import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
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
import { quickReactions, type ReactionStamp, reactionOf } from './reactions'
import type { FriendMealVM } from './types'

/** Props of FriendMealScreen. */
export interface FriendMealScreenProps {
  readonly vm: FriendMealVM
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
}

/**
 * 友だちの食事: who and when, then each item's photo in the ratio it was taken with its memo.
 * Never the feeling, the rank, the kind or the place (asking "where?" happens in the thread).
 * At the foot, for the friend: one stamp and a message, seen only by the two of them.
 */
export function FriendMealScreen({
  vm,
  onBack,
  onMore,
  onStamp,
  onMoreStamps,
  onStampTouch,
  onMessage,
  onThread,
}: FriendMealScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  const scale = useTextScale()
  const sent = vm.sentStamp
  // The four offered first fill a row (two at the largest text).
  const columns = scale >= 1.6 ? 2 : 4
  const columnGap = s('space2')
  const cell = Math.floor((width - columnGap * (columns - 1)) / columns)
  // A stamp chosen in the sheet takes the first place of the row, so the one sent is always in
  // view; it is pressed there as the sheet goes down.
  const [sentAtOpen] = useState(sent)
  const fromSheet =
    sent !== undefined && !quickReactions.some((r) => r.key === sent)
  const row =
    sent !== undefined && fromSheet
      ? [reactionOf(sent), ...quickReactions.slice(0, -1)]
      : quickReactions
  return (
    <View style={{ flex: 1 }}>
      <NavBar onBack={onBack} onMore={onMore} />
      <Screen
        topSpace={navBarHeight + s('space2')}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <PersonMark size={Math.round(40 * Math.min(scale, 1.4))} />
          <View style={{ flex: 1 }}>
            <Text variant="footnote" color="inkSecondary">
              {vm.when}
            </Text>
            <Text variant="title" accessibilityRole="header">
              {vm.name}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: s('space6'), gap: s('space8') }}>
          {vm.prints.map((p, i) => (
            <FadeIn key={p.key} index={i} style={{ gap: s('space3') }}>
              {p.photo ? (
                <OriginalPhoto
                  photo={p.photo}
                  width={width}
                  maxHeight={screen * 1.25}
                />
              ) : (
                <Slip name={p.name ?? ''} size={width} />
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
          ))}
        </View>

        {/* The rule opens the part for the friend: above it, the same space as between the
            prints; below it, the space of a section's rule (space5). */}
        <View style={{ marginTop: s('space8') }}>
          <Rule style={{ marginBottom: s('space5') }} />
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
            {row.map((r) => {
              const chosen = sent === r.key
              return (
                <Pressable
                  key={r.key}
                  disabled={sent !== undefined}
                  onPress={() => onStamp?.(r.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`スタンプ「${r.label}」を送る`}
                  accessibilityState={{
                    disabled: sent !== undefined,
                    selected: chosen,
                  }}
                  style={({ pressed }) => ({
                    width: cell,
                    alignItems: 'center',
                    opacity: sent && !chosen ? 0.32 : pressed ? 0.7 : 1,
                  })}
                >
                  <ReactionSeal
                    stamp={r.key}
                    size={60}
                    pressed={chosen}
                    animate
                    pressOnArrival={chosen && fromSheet && sent !== sentAtOpen}
                    onTouch={onStampTouch}
                  />
                </Pressable>
              )
            })}
          </View>
          {/* Every other emoji opens in a sheet; gone once the one stamp is sent. */}
          {sent ? null : (
            <TextLink
              onPress={onMoreStamps}
              style={{ alignSelf: 'flex-end', marginTop: s('space4') }}
            >
              ほかのスタンプ
            </TextLink>
          )}
          <View style={{ marginTop: s('space6'), gap: s('space3') }}>
            <MessageField placeholder="メッセージを送る" onSend={onMessage} />
            {vm.sentMessage || sent ? (
              <TextLink onPress={onThread} style={{ alignSelf: 'flex-end' }}>
                やりとりを見る
              </TextLink>
            ) : null}
          </View>
        </View>
      </Screen>
    </View>
  )
}
