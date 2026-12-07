import { printGap, quietMotion } from '@hinami/design'
import { Pressable, View } from 'react-native'
import {
  GlassIconButton,
  PrimaryButton,
  SecondaryButton,
} from '../../components/Controls'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn, PressableScale, useAnimatedTo } from '../../components/Motion'
import { FreshRing, PersonMark } from '../../components/PersonMark'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { Sample } from '../../components/Sample'
import {
  gridColumns,
  HeadingGroup,
  Rule,
  Screen,
  useContentWidth,
} from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale } from '../../theme/theme'
import { SealFrame } from './FriendSeal'
import { GlassPill } from './parts'
import type {
  FriendFeedDayVM,
  FriendFeedEntryVM,
  FriendsEmptyOption,
  FriendsTabVM,
} from './types'

/** Props of FriendsScreen. */
export interface FriendsScreenProps {
  readonly vm: FriendsTabVM
  readonly onOpenMeal?: (id: string) => void
  readonly onThreads?: () => void
  readonly onFriendList?: () => void
  /** QR コードを見せる (the add button, and the empty state). */
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
  /** The design option for the page before the first friend (as it is unless given). */
  readonly empty?: FriendsEmptyOption
}

/**
 * The id the friend list goes by when it is open beside 友だち (the right page of a spread): the
 * 「N人」 line beside the title gets the selection ribbon.
 */
export const friendListSelection = 'friend-list'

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
  empty,
}: FriendsScreenProps) {
  const s = useSpace()
  const scale = useTextScale()
  const none = vm.friendsCount === 0
  const listOpen = useSpreadSelected(friendListSelection)
  return (
    <Screen
      toolbar={[
        none ? null : (
          <GlassPill
            key="messages"
            icon="message"
            label="メッセージ"
            count={vm.unreadThreads}
            onPress={onThreads}
          />
        ),
        <GlassIconButton
          key="qr"
          icon="qr"
          label="QR コードで友だちを足す"
          onPress={onShowQr}
        />,
      ]}
    >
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
            accessibilityLabel={`友だち${vm.friendsCount}人、一覧を開く`}
            {...selectedA11y(listOpen)}
            hitSlop={8}
          >
            <Text variant="subhead" color="gold" style={{ fontWeight: '500' }}>
              {`${vm.friendsCount}人 ›`}
            </Text>
          </Pressable>
        )}
        <SelectionRibbon selected={listOpen} />
      </View>
      {none ? (
        empty ? (
          <FriendsEmptyOptionView
            option={empty}
            sample={vm.sample}
            onShowQr={onShowQr}
            onScanQr={onScanQr}
          />
        ) : (
          <FriendsEmpty onShowQr={onShowQr} onScanQr={onScanQr} />
        )
      ) : (
        <>
          <View style={{ height: s('space6') }} />
          {vm.days.length === 0 ? (
            <FeedWaiting sample={vm.sample} />
          ) : (
            <View style={{ gap: s('space10') }}>
              {vm.days.map((d, i) => (
                <FeedDay key={d.id} day={d} index={i} onOpenMeal={onOpenMeal} />
              ))}
            </View>
          )}
          {vm.days.length === 0 ? null : (
            <View style={{ marginTop: s('space6') }}>
              <Rule style={{ marginBottom: s('space6') }} />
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
 * written under photos in an album. A meal not opened yet rings the friend's mark in gold.
 */
export function FeedEntry({
  entry,
  onOpen,
  width: within,
  pendingName,
}: {
  readonly entry: FriendFeedEntryVM
  readonly onOpen?: (id: string) => void
  /** Width to lay the prints in, when narrower than the page (a preview in a frame). */
  readonly width?: number
  /** The name is a placeholder still to be written (the preview on 名前を決める). */
  readonly pendingName?: boolean
}) {
  const s = useSpace()
  const scale = useTextScale()
  const page = useContentWidth()
  const width = within ?? page
  const columns = gridColumns(scale >= 1.6 ? 2 : 3, width)
  const gap = s(printGap)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  const ring = useAnimatedTo(entry.unseen ? 1 : 0, quietMotion.exitMs)
  const mark = Math.round(28 * Math.min(scale, 1.4))
  const selected = useSpreadSelected(entry.id)
  return (
    <PressableScale
      onPress={() => onOpen?.(entry.id)}
      accessibilityRole="button"
      accessibilityLabel={entry.a11yLabel}
      {...selectedA11y(selected)}
      style={{ gap: s('space2') }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space2'),
        }}
      >
        {/* A meal not opened yet rings the friend's mark in gold, as a new story does. */}
        <View style={{ margin: 4 }}>
          <FreshRing size={mark} opacity={ring} />
          <PersonMark size={mark} />
        </View>
        <View
          style={{
            flex: 1,
            flexDirection: scale >= 1.3 ? 'column' : 'row',
            alignItems: scale >= 1.3 ? 'flex-start' : 'baseline',
            gap: scale >= 1.3 ? 0 : s('space2'),
          }}
        >
          <Text
            variant="name"
            color={pendingName ? 'inkSecondary' : 'ink'}
            numberOfLines={scale >= 1.3 ? 2 : 1}
          >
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
      {entry.more > 0 ? (
        <Text variant="caption" color="inkSecondary">
          {`ほか${entry.more}品`}
        </Text>
      ) : null}
      <SelectionRibbon selected={selected} />
    </PressableScale>
  )
}

/**
 * Friends, but nothing shared yet: how sharing works in both directions, then the page as it
 * will be (a friend's sample day) drawn faint and melting into the paper, as 日々 is before its
 * first record.
 */
function FeedWaiting({ sample }: { readonly sample?: FriendsTabVM['sample'] }) {
  const s = useSpace()
  return (
    <FadeIn style={{ gap: s('space3') }}>
      <Text variant="body" color="inkSecondary">
        友だちが食事をシェアすると、ここに日ごとに並びます。あなたの食事は、確認カードや食事の詳細で「友だち」を選ぶと、友だちに見えます。
      </Text>
      {sample ? (
        <View style={{ marginTop: s('space3') }}>
          <FriendsSample sample={sample} />
        </View>
      ) : null}
    </FadeIn>
  )
}

/**
 * A friend's meals as they will stand here (the made-up friend そら), drawn faint and melting
 * into the paper. It cannot be pressed; VoiceOver reads it as one sample.
 */
function FriendsSample({
  sample,
}: {
  readonly sample: NonNullable<FriendsTabVM['sample']>
}) {
  const s = useSpace()
  return (
    <Sample label={sample.label}>
      <View style={{ gap: s('space6') }}>
        {sample.entries.map((e) => (
          <FeedEntry key={e.id} entry={e} />
        ))}
      </View>
    </Sample>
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
    'スタンプとメッセージは、2人のあいだだけで届きます',
  ]
  return (
    <View style={{ paddingTop: s('space8'), gap: s('space6') }}>
      {/* You and a friend: two people, a little overlapped, as on the QR screens. */}
      <FadeIn style={{ flexDirection: 'row' }}>
        <PersonMark size={56} />
        <View style={{ marginLeft: -12 }}>
          <PersonMark size={56} ring />
        </View>
      </FadeIn>
      <FadeIn index={1} style={{ gap: s('space3') }}>
        <HeadingGroup>
          <Text variant="heading">気の知れた人と、食事を見せ合えます</Text>
          <Text variant="body" color="inkSecondary">
            友だちになった人にだけ、シェアした食事が届きます。スタンプやメッセージも受け取れます。会っているときに、片方が
            QR コードを見せて、もう片方が読み取ると、その場で友だちになります。
          </Text>
        </HeadingGroup>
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

/** Size of the friends seal's frame on the empty page, and with large text. */
const sealFrameSize = { regular: 88, large: 64 } as const

/** What friends see, what comes back and how to connect, before the first friend. */
const emptyParagraph =
  'スタンプやメッセージも送り合えます。友だちに見えるのは、シェアした食事の写真とメモだけで、気持ちや順位、場所は見せません。会っているときに、片方が QR コードを見せて、もう片方が読み取ると、その場で友だちになります。'

/**
 * 友だち before the first friend, in a design option to compare: one paragraph on what comes back,
 * what friends see and how to connect, and the two buttons; no marks, no ruled promises, no
 * count. With large text the buttons come before the paragraph, so they are on the first screen
 * of a small iPhone. 見本 adds a friend's meals drawn faint under the buttons; 友だちの印 sets the
 * friends seal at the top as the frame it will be pressed in.
 */
function FriendsEmptyOptionView({
  option,
  sample,
  onShowQr,
  onScanQr,
}: {
  readonly option: FriendsEmptyOption
  readonly sample?: FriendsTabVM['sample']
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}) {
  const s = useSpace()
  const large = useTextScale() >= 1.3
  const heading = (
    <Text variant="heading">気の知れた人と、食事を見せ合えます</Text>
  )
  const paragraph = (
    <Text variant="body" color="inkSecondary">
      {emptyParagraph}
    </Text>
  )
  const buttons = (
    <FadeIn index={2} style={{ gap: s('space3') }}>
      <PrimaryButton label="QR コードを見せる" onPress={onShowQr} />
      <SecondaryButton label="QR コードを読み取る" onPress={onScanQr} />
    </FadeIn>
  )
  return (
    <View style={{ paddingTop: s('space8'), gap: s('space6') }}>
      {option.type === 'seal' ? (
        <FadeIn>
          <SealFrame
            size={large ? sealFrameSize.large : sealFrameSize.regular}
          />
        </FadeIn>
      ) : null}
      {large ? (
        <>
          <FadeIn index={1}>{heading}</FadeIn>
          {buttons}
          <FadeIn index={3}>{paragraph}</FadeIn>
        </>
      ) : (
        <>
          <FadeIn index={1}>
            <HeadingGroup>
              {heading}
              {paragraph}
            </HeadingGroup>
          </FadeIn>
          {buttons}
        </>
      )}
      {option.type === 'sample' && sample ? (
        <FadeIn index={3} style={{ marginTop: s('space8') - s('space6') }}>
          <FriendsSample sample={sample} />
        </FadeIn>
      ) : null}
    </View>
  )
}
