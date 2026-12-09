import { View } from 'react-native'
import { FadeIn, PressableScale } from '../../components/Motion'
import { NavBar, useTitleUnderRow } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import { HeadingGroup, Rule, Screen } from '../../components/Screen'
import { Text } from '../../components/Text'
import { UnreadDot } from '../../components/Unread'
import { useSpace, useTextScale } from '../../theme/theme'
import type { ThreadRowVM, ThreadsVM } from './types'

/** Props of ThreadsScreen. */
export interface ThreadsScreenProps {
  readonly vm: ThreadsVM
  readonly onBack?: () => void
  /**
   * Close, in place of back: on the iPhone Duo opened like a book, メッセージ takes both pages as
   * a full-screen cover (the threads and the thread open beside them), closed by × at the top
   * right (direction.md "広い画面").
   */
  readonly onClose?: () => void
  readonly onOpen?: (friendId: string) => void
}

/**
 * メッセージ: one thread per friend, the newest exchange first. A thread is seen only by the two
 * people in it; other friends never see its count or its words.
 */
export function ThreadsScreen({
  vm,
  onBack,
  onClose,
  onOpen,
}: ThreadsScreenProps) {
  const s = useSpace()
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        onClose={onClose}
        scrolledTitle={{ text: 'メッセージ', shown: pageTitle.under }}
      />
      <Screen bar onScroll={pageTitle.onScroll}>
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          onLayout={pageTitle.onTitleLayout}
        >
          メッセージ
        </Text>
        <View style={{ height: s('space6') }} />
        {vm.rows.length === 0 ? (
          <View style={{ gap: s('space3') }}>
            <HeadingGroup>
              <Text variant="heading">やりとりは、まだありません</Text>
              <Text variant="body" color="inkSecondary">
                友だちの食事を開いて、スタンプやメッセージを送ると、ここに友だちごとのやりとりが並びます。
              </Text>
            </HeadingGroup>
          </View>
        ) : (
          <View>
            <Rule />
            {vm.rows.map((r, i) => (
              <FadeIn key={r.friendId} index={i}>
                <ThreadRow row={r} onOpen={onOpen} />
                <Rule />
              </FadeIn>
            ))}
          </View>
        )}
        <Text
          variant="footnote"
          color="inkSecondary"
          style={{ marginTop: s('space6') }}
        >
          やりとりは、あなたとその友だちにだけ見えます。ほかの友だちには、やりとりがあることも見えません。
        </Text>
      </Screen>
    </View>
  )
}

/** One thread: the friend, the last words (or the last stamp) and when. */
function ThreadRow({
  row,
  onOpen,
}: {
  readonly row: ThreadRowVM
  readonly onOpen?: (friendId: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  const selected = useSpreadSelected(row.friendId)
  return (
    <PressableScale
      onPress={() => onOpen?.(row.friendId)}
      accessibilityRole="button"
      accessibilityLabel={row.a11yLabel}
      {...selectedA11y(selected)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space4'),
      }}
    >
      <PersonMark size={Math.round(44 * Math.min(scale, 1.3))} />
      <View style={{ flex: 1, gap: 2 }}>
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            alignItems: stacked ? 'flex-start' : 'baseline',
            gap: stacked ? 0 : s('space2'),
          }}
        >
          <Text
            variant="name"
            numberOfLines={stacked ? 2 : 1}
            style={{ flexShrink: 1 }}
          >
            {row.name}
          </Text>
          {stacked ? null : <View style={{ flex: 1 }} />}
          <Text variant="caption" color="inkSecondary">
            {row.time}
          </Text>
        </View>
        <Text
          variant="footnote"
          color={row.unread ? 'ink' : 'inkSecondary'}
          numberOfLines={2}
        >
          {row.preview}
        </Text>
      </View>
      <View style={{ width: 10, alignItems: 'flex-end' }}>
        {row.unread ? <UnreadDot /> : null}
      </View>
      <SelectionRibbon selected={selected} rise={0} />
    </PressableScale>
  )
}
