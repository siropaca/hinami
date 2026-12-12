import { quietMotion } from '@hinami/design'
import { Pressable, View } from 'react-native'
import {
  GlassIconButton,
  PrimaryButton,
  SecondaryButton,
} from '../../components/Controls'
import { TabWordmark } from '../../components/Logo'
import { MealPrints } from '../../components/MealPrints'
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
import { GlassCountButton } from './parts'
import type { FriendFeedDayVM, FriendFeedEntryVM, FriendsTabVM } from './types'

/** Props of FriendsScreen. */
export interface FriendsScreenProps {
  readonly vm: FriendsTabVM
  /** Opens 友だちの食事, at a print when one of the meal's prints was pressed. */
  readonly onOpenMeal?: (id: string, itemKey?: string) => void
  readonly onThreads?: () => void
  readonly onFriendList?: () => void
  /** QR コードを見せる (the add button, and the empty state). */
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
  /**
   * The left page of a spread before the first friend: the friends seal alone, large, as what is
   * shown; the words and the buttons are the right page (FriendsEmptyPage), as on the other
   * spreads that ask something once (direction.md "広い画面").
   */
  readonly emptySpread?: boolean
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
  emptySpread,
}: FriendsScreenProps) {
  const s = useSpace()
  const scale = useTextScale()
  const none = vm.friendsCount === 0
  const listOpen = useSpreadSelected(friendListSelection)
  return (
    <Screen
      header={<TabWordmark />}
      toolbar={[
        none ? null : (
          <GlassCountButton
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
          label="QR コードで友だちを追加"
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
        emptySpread ? (
          <FadeIn style={{ paddingTop: s('space10'), alignItems: 'center' }}>
            <SealFrame size={sealFrameSize.spread} />
          </FadeIn>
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
                ここには、友だちがシェアした食事だけが並びます。好みや順位、場所は、お互いに見えません。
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
  readonly onOpenMeal?: (id: string, itemKey?: string) => void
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
 * One friend's meal: who and when, then all of its prints in a row that scrolls sideways, as on
 * 日々, with the name under each photo like captions written under photos in an album. A meal
 * not opened yet rings the friend's mark in gold. Who and when opens 友だちの食事 at its top; a
 * print opens it at that print.
 */
export function FeedEntry({
  entry,
  onOpen,
  width: within,
  bleed,
  pendingName,
}: {
  readonly entry: FriendFeedEntryVM
  readonly onOpen?: (id: string, itemKey?: string) => void
  /** Width to lay the prints in, when narrower than the page (a preview in a frame). */
  readonly width?: number
  /** The margin the prints reach into as they scroll (the frame's padding, in a preview). */
  readonly bleed?: number
  /** The name is a placeholder still to be written (the preview on 名前を決める). */
  readonly pendingName?: boolean
}) {
  const s = useSpace()
  const scale = useTextScale()
  const page = useContentWidth()
  const width = within ?? page
  const ring = useAnimatedTo(entry.unseen ? 1 : 0, quietMotion.exitMs)
  const mark = Math.round(28 * Math.min(scale, 1.4))
  const selected = useSpreadSelected(entry.id)
  // A slip already shows its name: only a photo gets the name under it.
  const captions = Object.fromEntries(
    entry.prints.map((p) => [p.key, p.photo ? p.name : undefined]),
  )
  return (
    <View style={{ gap: s('space2') }}>
      <PressableScale
        onPress={() => onOpen?.(entry.id)}
        accessibilityRole="button"
        accessibilityLabel={entry.a11yLabel}
        {...selectedA11y(selected)}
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
      </PressableScale>
      <MealPrints
        thumbs={entry.prints.map((p) => p.thumb)}
        width={width}
        columns={gridColumns(scale >= 1.6 ? 2 : 3, width)}
        bleed={bleed}
        showKind={false}
        captions={captions}
        onOpen={
          onOpen
            ? (at) => onOpen(entry.id, 'itemId' in at ? at.itemId : undefined)
            : undefined
        }
      />
      <SelectionRibbon selected={selected} />
    </View>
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
 * Size of the friends seal's frame on the empty page, with large text, and alone on the left page
 * of a spread.
 */
const sealFrameSize = { regular: 88, large: 64, spread: 144 } as const

/** What friends see, what comes back and how to connect, before the first friend. */
const emptyParagraph =
  'スタンプやメッセージも送り合えます。友だちに見えるのは、シェアした食事の写真とメモだけで、好みや順位、場所は見せません。会っているときに、片方が QR コードを見せて、もう片方が読み取ると、その場で友だちになります。'

/**
 * What 友だち says before the first friend: one paragraph on what comes back, what friends see and
 * how to connect, and the two buttons. With large text the buttons come before the paragraph, so
 * they are on the first screen of a small iPhone.
 * @returns The heading, the paragraph and the buttons.
 */
function FriendsEmptyWords({
  onShowQr,
  onScanQr,
}: {
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}) {
  const s = useSpace()
  const large = useTextScale() >= 1.3
  const heading = (
    <Text variant="heading">気心の知れた人と、食事を見せ合えます</Text>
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
  return large ? (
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
  )
}

/**
 * 友だち before the first friend: the friends seal at the top as the frame it will be pressed in
 * (捺印欄; shu and the date are printed when a friendship is made, the two halves joining), then
 * the words and the buttons. No sample: a made-up friend's meals read as a stranger's.
 */
export function FriendsEmpty({
  onShowQr,
  onScanQr,
}: {
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}) {
  const s = useSpace()
  const large = useTextScale() >= 1.3
  return (
    <View style={{ paddingTop: s('space8'), gap: s('space6') }}>
      <FadeIn>
        <SealFrame size={large ? sealFrameSize.large : sealFrameSize.regular} />
      </FadeIn>
      <FriendsEmptyWords onShowQr={onShowQr} onScanQr={onScanQr} />
    </View>
  )
}

/**
 * The right page of 友だち on a spread before the first friend: the words and the buttons, beside
 * the seal alone on the left page (FriendsScreen emptySpread).
 */
export function FriendsEmptyPage({
  onShowQr,
  onScanQr,
}: {
  readonly onShowQr?: () => void
  readonly onScanQr?: () => void
}) {
  const s = useSpace()
  return (
    <Screen bar withChrome={false}>
      <View style={{ paddingTop: s('space8'), gap: s('space6') }}>
        <FriendsEmptyWords onShowQr={onShowQr} onScanQr={onScanQr} />
      </View>
    </Screen>
  )
}
