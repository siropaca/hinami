import { printGap, radius, stampTilt } from '@hinami/design'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import {
  NavBar,
  NavBarEdge,
  pageTopGap,
  useNavBarSpace,
  useTitleUnderRow,
} from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { Rule, useBottomEdge, useContentWidth } from '../../components/Screen'
import { useScrolled } from '../../components/ScrollEdge'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { MessageField, ReactionSeal } from './parts'
import type { MealRefVM, ThreadMessageVM, ThreadVM } from './types'

/** Props of ThreadScreen. */
export interface ThreadScreenProps {
  readonly vm: ThreadVM
  readonly onBack?: () => void
  readonly onSend?: (text: string) => void
  /** Opens the meal a message answers (the friend's, or the user's own). */
  readonly onRef?: (ref: MealRefVM) => void
  /** The … beside one of the friend's messages (or a long press on it): コピー, 通報する. */
  readonly onMessageMenu?: (messageId: string) => void
}

/**
 * スレッド: everything exchanged with one friend, oldest first. Messages are set on slips of
 * paper (theirs on the paper tone, the user's pressed in ink), stamps are pressed straight on
 * the page, and an answer to a meal carries that meal's prints above it. As in other messaging
 * apps, the tab bar and いまの食事の帯 are hidden here, so the field sits at the bottom.
 */
export function ThreadScreen({
  vm,
  onBack,
  onSend,
  onRef,
  onMessageMenu,
}: ThreadScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const edge = useBottomEdge()
  const navBarHeight = useNavBarSpace()
  const scroll = useRef<ScrollViewInstance>(null)
  // The name is the page's own title: the row says it again only once it has scrolled away.
  const nameRow = useTitleUnderRow()
  const [scrolled, onScroll] = useScrolled(nameRow.onScroll)
  const [keyboard, setKeyboard] = useState(0)
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => setKeyboard(e.endCoordinates.height),
    )
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboard(0),
    )
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  const fieldBottom = keyboard > 0 ? keyboard + s('space2') : edge + s('space2')
  const firstFriendMessage = vm.entries.find(
    (e) => e.type === 'message' && e.from === 'friend',
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar
        onBack={onBack}
        scrolledTitle={{ text: vm.name, shown: nameRow.under }}
      />
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() =>
          scroll.current?.scrollToEnd({ animated: false })
        }
        contentContainerStyle={{
          paddingTop: insets.top + navBarHeight + s(pageTopGap),
          paddingHorizontal: s('space5'),
          paddingBottom: fieldBottom + 64 + s('space4'),
          gap: s('space3'),
        }}
      >
        <View
          onLayout={nameRow.onWrapperLayout('head')}
          style={{
            alignItems: 'center',
            gap: s('space2'),
            paddingBottom: s('space4'),
          }}
        >
          <PersonMark size={64} />
          <Text variant="title" align="center" onLayout={nameRow.onTitleLayout}>
            {vm.name}
          </Text>
          <Text variant="caption" color="inkSecondary" align="center">
            {vm.since}
          </Text>
          <Text
            variant="footnote"
            color="inkSecondary"
            align="center"
            style={{ marginTop: s('space2') }}
          >
            このやりとりは、お二人だけに見えます。
          </Text>
        </View>
        {vm.entries.map((e, i) =>
          e.type === 'day' ? (
            <DayLine key={e.key} label={e.label} />
          ) : (
            <FadeIn key={e.key} index={Math.max(0, i - vm.entries.length + 4)}>
              <MessageBlock m={e} onRef={onRef} onMenu={onMessageMenu} />
            </FadeIn>
          ),
        )}
        {firstFriendMessage ? null : (
          <Text
            variant="footnote"
            color="inkSecondary"
            align="center"
            style={{ marginTop: s('space4') }}
          >
            {`${vm.name}さんからの返事は、ここに届きます。`}
          </Text>
        )}
      </ScrollView>
      <NavBarEdge visible={scrolled} />
      <View
        style={{
          position: 'absolute',
          left: s('space4'),
          right: s('space4'),
          bottom: fieldBottom,
        }}
      >
        <MessageField floating placeholder="メッセージ" onSend={onSend} />
      </View>
    </View>
  )
}

/** A day line in the thread: ── 昨日 ──. */
function DayLine({ label }: { readonly label: string }) {
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        marginVertical: s('space3'),
      }}
    >
      <Rule style={{ flex: 1 }} />
      <Text variant="caption" color="inkSecondary">
        {label}
      </Text>
      <Rule style={{ flex: 1 }} />
    </View>
  )
}

/** The meal a message answers: a caption and its prints, tappable. */
function RefPrints({
  mealRef: r,
  mine,
  onPress,
}: {
  readonly mealRef: MealRefVM
  readonly mine: boolean
  readonly onPress?: () => void
}) {
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${r.label}を開く`}
      style={({ pressed }) => ({
        alignSelf: mine ? 'flex-end' : 'flex-start',
        alignItems: mine ? 'flex-end' : 'flex-start',
        gap: s('space1') + 2,
        marginTop: s('space3'),
        marginBottom: s('space1'),
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text variant="caption" color="inkSecondary">
        {r.label}
      </Text>
      <View style={{ flexDirection: 'row', gap: s(printGap) }}>
        {r.thumbs.slice(0, 3).map((t) => (
          <ItemThumb key={t.itemId} t={t} size={56} />
        ))}
      </View>
    </Pressable>
  )
}

/**
 * One message or stamp, on the side of the one who sent it, with the time beside it. The
 * friend's have a … after the time (コピー, 通報する), so a message is reported where it is
 * read; a long press opens the same, as in other messaging apps.
 */
function MessageBlock({
  m,
  onRef,
  onMenu,
}: {
  readonly m: ThreadMessageVM
  readonly onRef?: (ref: MealRefVM) => void
  readonly onMenu?: (messageId: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const mine = m.from === 'me'
  const time = (
    <Text
      variant="caption2"
      color="inkSecondary"
      style={{ fontVariant: ['tabular-nums'] }}
    >
      {m.time}
    </Text>
  )
  const withMenu = !mine && !m.reported
  const menu = withMenu
    ? {
        onLongPress: () => onMenu?.(m.id),
        accessibilityActions: [{ name: 'menu', label: 'メニュー' }],
        onAccessibilityAction: () => onMenu?.(m.id),
      }
    : {}
  const more = withMenu ? (
    <Pressable
      onPress={() => onMenu?.(m.id)}
      accessibilityRole="button"
      accessibilityLabel="このメッセージのメニュー"
      hitSlop={8}
      style={({ pressed }) => ({
        width: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <Icon name="more" size={18} color="inkSecondary" />
    </Pressable>
  ) : null
  let body: ReactNode
  if (m.reported) {
    body = (
      <Text variant="footnote" color="inkSecondary">
        通報したメッセージは、表示していません
      </Text>
    )
  } else if (m.stamp) {
    body = (
      <Pressable
        {...menu}
        accessible
        accessibilityLabel={m.a11yLabel}
        style={{ padding: 4 }}
      >
        <ReactionSeal
          stamp={m.stamp}
          size={72}
          pressed
          tilt={stampTilt(m.id)}
        />
      </Pressable>
    )
  } else {
    body = (
      <Pressable
        {...menu}
        accessible
        accessibilityLabel={m.a11yLabel}
        style={{
          maxWidth: Math.round(width * (scale >= 1.3 ? 0.86 : 0.76)),
          backgroundColor: mine ? colors.ink : colors.surface,
          borderRadius: radius.radiusSlip,
          paddingVertical: s('space2') + 2,
          paddingHorizontal: s('space3') + 2,
        }}
      >
        <Text variant="body" color={mine ? 'paper' : 'ink'}>
          {m.text ?? ''}
        </Text>
      </Pressable>
    )
  }
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
      {m.ref && !m.reported ? (
        <RefPrints
          mealRef={m.ref}
          mine={mine}
          onPress={() => (m.ref ? onRef?.(m.ref) : undefined)}
        />
      ) : null}
      {/* At the largest sizes the time goes under the message, so the line keeps its width. */}
      <View
        style={
          scale >= 1.6
            ? { alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }
            : {
                flexDirection: mine ? 'row-reverse' : 'row',
                alignItems: 'flex-end',
                gap: s('space2'),
              }
        }
      >
        {body}
        {m.reported ? null : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            {time}
            {more}
          </View>
        )}
      </View>
    </View>
  )
}
