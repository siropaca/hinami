import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { SectionHeading, TextLink } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { OriginalPhoto } from '../../components/Photo'
import {
  Screen,
  useContentWidth,
  useScreenWidth,
} from '../../components/Screen'
import { Slip } from '../../components/Slip'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import { MessageField, ReactionSeal } from './parts'
import {
  moreReactions,
  quickReactions,
  type ReactionDef,
  type ReactionStamp,
  reactionOf,
} from './reactions'
import type { FriendMealVM } from './types'

/** Props of FriendMealScreen. */
export interface FriendMealScreenProps {
  readonly vm: FriendMealVM
  readonly onBack?: () => void
  /** … : 通報. */
  readonly onMore?: () => void
  readonly onStamp?: (stamp: ReactionStamp) => void
  /** The sent seal touches the paper (the route plays a light haptic). */
  readonly onStampTouch?: () => void
  readonly onMessage?: (text: string) => void
  /** Opens the thread with this friend. */
  readonly onThread?: () => void
}

/**
 * 友だちの食事: who and when, then each item's photo in the ratio it was taken with its memo.
 * Never the feeling, the rank, the kind or the place (asking "where?" happens in the thread).
 * At the foot, addressed to the friend: one stamp, and a message.
 */
export function FriendMealScreen({
  vm,
  onBack,
  onMore,
  onStamp,
  onStampTouch,
  onMessage,
  onThread,
}: FriendMealScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  const scale = useTextScale()
  const sent = vm.sentStamp
  // The four offered first fill a row (two at the largest text); the rest are smaller, six across.
  const columns = scale >= 1.6 ? 2 : 4
  const columnGap = s('space2')
  const cell = Math.floor((width - columnGap * (columns - 1)) / columns)
  const moreColumns = scale >= 1.6 ? 4 : 6
  const moreCell = Math.floor(
    (width - columnGap * (moreColumns - 1)) / moreColumns,
  )
  // Open already when the stamp sent is one of the rest, so it shows where it was chosen.
  const [showMore, setShowMore] = useState(
    sent !== undefined && !quickReactions.some((r) => r.key === sent),
  )
  /** One stamp to send: the seal, pressed once it is the one sent. */
  const stampButton = (r: ReactionDef, w: number, size: number) => {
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
          width: w,
          alignItems: 'center',
          opacity: sent && !chosen ? 0.32 : pressed ? 0.7 : 1,
        })}
      >
        <ReactionSeal
          stamp={r.key}
          size={size}
          pressed={chosen}
          animate
          onTouch={onStampTouch}
        />
      </Pressable>
    )
  }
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

        <View style={{ marginTop: s('space10') }}>
          <SectionHeading title={`${vm.name}へ`} />
          <Text variant="footnote" color="inkSecondary">
            {sent
              ? `${reactionOf(sent).key} を送りました。${vm.name}さんとのやりとりに届いています。`
              : 'スタンプを1つ送れます。'}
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
            {quickReactions.map((r) => stampButton(r, cell, 60))}
          </View>
          {showMore ? (
            <FadeIn
              style={{
                marginTop: s('space5'),
                flexDirection: 'row',
                flexWrap: 'wrap',
                columnGap,
                rowGap: s('space3'),
              }}
            >
              {moreReactions.map((r) => stampButton(r, moreCell, 44))}
            </FadeIn>
          ) : sent ? null : (
            <TextLink
              onPress={() => setShowMore(true)}
              style={{ marginTop: s('space4') }}
            >
              ほかのスタンプ
            </TextLink>
          )}
          <View style={{ marginTop: s('space6'), gap: s('space3') }}>
            <MessageField placeholder="メッセージを送る" onSend={onMessage} />
            {vm.sentMessage || sent ? (
              <TextLink onPress={onThread}>
                {`${vm.name}さんとのやりとりを見る`}
              </TextLink>
            ) : (
              <Text variant="caption" color="inkSecondary">
                メッセージは、この食事の写真を添えて届きます。
              </Text>
            )}
          </View>
        </View>
      </Screen>
    </View>
  )
}
