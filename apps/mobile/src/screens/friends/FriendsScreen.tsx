import { quietMotion, radius, screenMargin } from '@hinami/design'
import { Animated, Pressable, View } from 'react-native'
import {
  GlassIconButton,
  PrimaryButton,
  SecondaryButton,
} from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn, PressableScale, useAnimatedTo } from '../../components/Motion'
import { Rule, Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { FriendMark, GlassPill, NewDot } from './parts'
import { reactionOf } from './reactions'
import type { FriendFeedDayVM, FriendFeedEntryVM, FriendsTabVM } from './types'

/** Props of FriendsScreen. */
export interface FriendsScreenProps {
  readonly vm: FriendsTabVM
  readonly onOpenMeal?: (id: string) => void
  readonly onThreads?: () => void
  readonly onFriendList?: () => void
  /** QR コードを見せる (the add button, and the empty state). */
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}

/**
 * 友だち: the meals friends shared, by day, newest first, set like the pages of 日々 so a
 * friend's breakfast and a friend's dinner sit in the same album. A trial feature kept in
 * this one tab: messages and the friend list open from its header.
 */
export function FriendsScreen({
  vm,
  onOpenMeal,
  onThreads,
  onFriendList,
  onShowQr,
  onScanQr,
}: FriendsScreenProps) {
  const s = useSpace()
  const scale = useTextScale()
  const none = vm.friendsCount === 0
  const sparse = vm.days.flatMap((d) => d.entries).length < 3
  return (
    <Screen>
      <View
        style={{
          height: 52,
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {none ? null : (
          <GlassPill
            icon="message"
            label="メッセージ"
            count={vm.unreadThreads}
            onPress={onThreads}
          />
        )}
        <GlassIconButton
          icon="qr"
          label="QR コードで友だちを足す"
          onPress={onShowQr}
        />
      </View>
      <View
        style={{
          flexDirection: scale >= 1.3 ? 'column' : 'row',
          alignItems: scale >= 1.3 ? 'flex-start' : 'baseline',
          gap: scale >= 1.3 ? 0 : s('space3'),
        }}
      >
        <Text variant="titleLarge" accessibilityRole="header">
          友だち
        </Text>
        {none ? null : (
          <Pressable
            onPress={onFriendList}
            accessibilityRole="button"
            accessibilityLabel={`友だち ${vm.friendsCount} 人、一覧を開く`}
            hitSlop={8}
          >
            <Text variant="subhead" color="gold" style={{ fontWeight: '500' }}>
              {`${vm.friendsCount} 人 ›`}
            </Text>
          </Pressable>
        )}
      </View>
      {none ? (
        <FriendsEmpty onShowQr={onShowQr} onScanQr={onScanQr} />
      ) : (
        <>
          <View style={{ height: s('space6') }} />
          {vm.days.length === 0 ? (
            <FeedWaiting who={vm.onlyFriendName} />
          ) : (
            <View style={{ gap: s('space10') }}>
              {vm.days.map((d, i) => (
                <FeedDay key={d.id} day={d} index={i} onOpenMeal={onOpenMeal} />
              ))}
            </View>
          )}
          {sparse && vm.days.length > 0 ? (
            <FadeIn
              index={vm.days.length}
              style={{ marginTop: s('space10'), gap: s('space3') }}
            >
              <EmptyPrints />
              <Text variant="footnote" color="inkSecondary">
                友だちがシェアするたびに、ここに新しい順に綴じられていきます。気持ちや順位、場所は、お互いに見えません。
              </Text>
            </FadeIn>
          ) : null}
          {sparse ? null : (
            <View style={{ marginTop: s('space10'), gap: s('space3') }}>
              <Rule />
              <Text variant="footnote" color="inkSecondary">
                ここには、友だちがシェアした食事だけが並びます。気持ちや順位、場所は、お互いに見えません。
              </Text>
            </View>
          )}
        </>
      )}
    </Screen>
  )
}

/** A day of the feed: the heading, then each friend's meal that day. */
function FeedDay({
  day,
  index,
  onOpenMeal,
}: {
  readonly day: FriendFeedDayVM
  readonly index: number
  readonly onOpenMeal?: (id: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <FadeIn index={index} style={{ gap: s('space3') }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={day.a11yLabel}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'baseline',
          gap: stacked ? 0 : s('space2'),
        }}
      >
        <Text variant="title">{day.heading}</Text>
        {day.note ? (
          <Text variant="footnote" color="inkSecondary">
            {day.note}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: s('space6') }}>
        {day.entries.map((e) => (
          <FeedEntry key={e.id} entry={e} onOpen={onOpenMeal} />
        ))}
      </View>
    </FadeIn>
  )
}

/**
 * One friend's meal: who and when, then the prints with the memo under each, like captions
 * written under photos in an album. A new meal carries a gold dot in the margin.
 */
export function FeedEntry({
  entry,
  onOpen,
}: {
  readonly entry: FriendFeedEntryVM
  readonly onOpen?: (id: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const columns = scale >= 1.6 ? 2 : 3
  const gap = s('space1') + 2
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  const dot = useAnimatedTo(entry.unseen ? 1 : 0, quietMotion.exitMs)
  return (
    <PressableScale
      onPress={() => onOpen?.(entry.id)}
      accessibilityRole="button"
      accessibilityLabel={entry.a11yLabel}
      style={{ gap: s('space2') }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space2'),
        }}
      >
        <View
          style={{
            position: 'absolute',
            left: -Math.round(screenMargin * 0.62),
            top: 0,
            bottom: 0,
            justifyContent: 'center',
          }}
        >
          <Animated.View style={{ opacity: dot }}>
            <NewDot />
          </Animated.View>
        </View>
        <FriendMark
          initial={entry.initial}
          size={Math.round(26 * Math.min(scale, 1.4))}
        />
        <View
          style={{
            flex: 1,
            flexDirection: scale >= 1.3 ? 'column' : 'row',
            alignItems: scale >= 1.3 ? 'flex-start' : 'baseline',
            gap: scale >= 1.3 ? 0 : s('space2'),
          }}
        >
          <Text variant="name" numberOfLines={scale >= 1.3 ? 2 : 1}>
            {entry.name}
          </Text>
          <Text variant="caption" color="inkSecondary">
            {entry.time}
          </Text>
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: gap,
          rowGap: s('space3'),
        }}
      >
        {entry.prints.map((p) => (
          <View key={p.key} style={{ width: size, gap: s('space1') + 2 }}>
            <ItemThumb t={p.thumb} size={size} />
            {p.name && p.photo ? (
              <Text
                variant="nameSmall"
                numberOfLines={scale >= 1.3 ? undefined : 2}
              >
                {p.name}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
      {entry.more > 0 || entry.sentStamp ? (
        <Text variant="caption" color="inkSecondary">
          {[
            entry.more > 0 ? `ほか ${entry.more} 品` : undefined,
            entry.sentStamp
              ? `「${reactionOf(entry.sentStamp).label}」を送りました`
              : undefined,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ) : null}
    </PressableScale>
  )
}

/** Three empty print frames, the album page waiting for what friends will share. */
function EmptyPrints() {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const columns = scale >= 1.6 ? 2 : 3
  const gap = s('space1') + 2
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', gap }}
    >
      {['a', 'b', 'c'].slice(0, columns).map((k) => (
        <View
          key={k}
          style={{
            width: size,
            height: size,
            borderRadius: radius.radiusPhoto,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.rule,
          }}
        />
      ))}
    </View>
  )
}

/**
 * Friends, but nothing shared yet: an album page waiting for its first print, and how sharing
 * works in both directions.
 */
function FeedWaiting({ who }: { readonly who?: string }) {
  const s = useSpace()
  const name = who ? `${who} さん` : '友だち'
  return (
    <FadeIn style={{ gap: s('space3') }}>
      <Text variant="title">今日</Text>
      <EmptyPrints />
      <Text variant="body" color="inkSecondary">
        {`${name}が食事をシェアすると、ここに日ごとに並びます。あなたの食事は、確認カードや食事の詳細で「友だち」を選ぶと、${name}に見えます。`}
      </Text>
    </FadeIn>
  )
}

/**
 * 友だち before the first friend: what this tab is for, how to connect (in person, by QR),
 * and what friends will and will not see.
 */
export function FriendsEmpty({
  onShowQr,
  onScanQr,
}: {
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}) {
  const s = useSpace()
  const promises = [
    'シェアを選んだ食事の、品の写真とメモだけが見えます',
    '気持ちや順位、場所は見せません',
    'スタンプとメッセージは、2 人のあいだだけで届きます',
  ]
  return (
    <View style={{ paddingTop: s('space8'), gap: s('space6') }}>
      <FadeIn style={{ flexDirection: 'row' }}>
        <FriendMark initial="" size={56} empty />
        <View style={{ marginLeft: -14 }}>
          <FriendMark initial="" size={56} empty />
        </View>
      </FadeIn>
      <FadeIn index={1} style={{ gap: s('space3') }}>
        <Text variant="heading">気の知れた人と、食事を見せ合えます</Text>
        <Text variant="body" color="inkSecondary">
          友だちになった人にだけ、シェアした食事が届きます。スタンプやメッセージも受け取れます。会っているときに、片方が
          QR コードを見せて、もう片方が読み取ると、その場で友だちになります。
        </Text>
      </FadeIn>
      <FadeIn index={2} style={{ gap: s('space3') }}>
        <PrimaryButton label="QR コードを見せる" onPress={onShowQr} />
        <SecondaryButton label="QR コードを読み取る" onPress={onScanQr} />
      </FadeIn>
      <FadeIn index={3}>
        <Rule />
        {promises.map((p) => (
          <View key={p}>
            <Text
              variant="footnote"
              color="inkSecondary"
              style={{ paddingVertical: s('space3') }}
            >
              {p}
            </Text>
            <Rule />
          </View>
        ))}
      </FadeIn>
    </View>
  )
}
