import { printGap, radius, stampTilt } from '@hinami/design'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { PersonMark } from '../../components/PersonMark'
import { Rule, useContentWidth } from '../../components/Screen'
import { chromeBottomSpace } from '../../components/TabBarStandIn'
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
  /** Leave room for the strip and the tab bar under the field (inside the tab). */
  readonly withChrome?: boolean
}

/**
 * スレッド: everything exchanged with one friend, oldest first. Messages are set on slips of
 * paper (theirs on the paper tone, the user's pressed in ink), stamps are pressed straight on
 * the page, and an answer to a meal carries that meal's prints above it.
 */
export function ThreadScreen({
  vm,
  onBack,
  onSend,
  onRef,
  onMessageMenu,
  withChrome = true,
}: ThreadScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const scroll = useRef<ScrollViewInstance>(null)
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
  const fieldBottom =
    keyboard > 0
      ? keyboard + s('space2')
      : withChrome
        ? chromeBottomSpace(insets.bottom) - 8
        : insets.bottom + s('space2')
  const firstFriendMessage = vm.entries.find(
    (e) => e.type === 'message' && e.from === 'friend',
  )
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <EdgeFade height={insets.top + navBarHeight + s('space2')} />
      <NavBar onBack={onBack} title={vm.name} />
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() =>
          scroll.current?.scrollToEnd({ animated: false })
        }
        contentContainerStyle={{
          paddingTop: insets.top + navBarHeight + s('space4'),
          paddingHorizontal: s('space5'),
          paddingBottom: fieldBottom + 64 + s('space4'),
          gap: s('space3'),
        }}
      >
        <View
          style={{
            alignItems: 'center',
            gap: s('space2'),
            paddingBottom: s('space4'),
          }}
        >
          <PersonMark size={64} />
          <Text variant="title" align="center">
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

/**
 * A stand-in for the OS scroll edge effect under the navigation bar: the paper fades in at the
 * top, so a thread that opens at its newest message does not run into the status bar.
 */
function EdgeFade({ height }: { readonly height: number }) {
  const { colors } = useTheme()
  const id = `edge-${useId().replace(/:/g, '')}`
  // Solid behind the bar, then a short fade (about 20 points) into the page.
  const solid = String(Math.max(0, (height - 20) / height))
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height,
        zIndex: 10,
      }}
    >
      <Svg width="100%" height={height} aria-hidden>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.paper} stopOpacity="1" />
            <Stop offset={solid} stopColor={colors.paper} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.paper} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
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
