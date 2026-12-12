import { emWidth, radius } from '@hinami/design'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  type AccessibilityActionEvent,
  AccessibilityInfo,
  Animated,
  Pressable,
  View,
} from 'react-native'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import { TextLink, usePillColor } from './Controls'
import { Icon } from './Icon'
import { MenuPanel } from './Menu'
import { HeadingGroup } from './Screen'
import { lineHeightOf, Text } from './Text'

/** One way of putting a card away. */
export interface CardPutAwayAction {
  readonly label: string
  readonly onPress: () => void
}

/**
 * How a card is put away, from the same place at its top right on every card (direction.md
 * "カードの操作の決まり"): × when there is one way (閉じる), 「…」 with a menu when there are
 * two (for now, and for good).
 */
export type CardPutAway =
  | {
      readonly type: 'close'
      /** What VoiceOver reads: what it closes (お知らせを閉じる). */
      readonly a11yLabel: string
      readonly onPress: () => void
    }
  | {
      readonly type: 'menu'
      /** The menu's title: the item's name, as the menu covers the card's question. */
      readonly title: string
      /** For now: あとで答える, 今日は閉じる. */
      readonly now: CardPutAwayAction
      /** For good: 好みに入れない, もう出さない, with a line on what happens. */
      readonly never: CardPutAwayAction & { readonly note: string }
    }

/** Diameter of the round ground under the corner's mark (a circle, never an oval). */
const cornerSize = 25

/** The corner's hit area. */
const cornerHit = 44

/** The corner comes this long after its card, and cannot be pressed before (ms). */
const cornerDelayMs = 500

/** Size of the › of a card that opens; the corner's mark is centered on the same line. */
const forwardSize = 14

/**
 * Where the corner sits: centered on the running head's first line, and on the column of the ›
 * of a card that opens, so the two marks at the card's right line up.
 * @returns The center of the mark, from the card's top and right edges.
 */
function useCornerCenter(): { readonly top: number; readonly right: number } {
  const s = useSpace()
  const scale = useTextScale()
  const pad = s('space4')
  return {
    top: pad + lineHeightOf('caption', scale) / 2,
    right: pad + forwardSize / 2,
  }
}

/**
 * The rotor's custom actions for the card's put-away actions, so VoiceOver reaches them on the
 * card itself as well as on the corner.
 * @param putAway - How the card is put away.
 * @returns Props for the card's accessibility element.
 */
function putAwayA11y(putAway: CardPutAway | undefined) {
  if (!putAway) return {}
  const actions =
    putAway.type === 'close'
      ? [{ name: 'close', label: putAway.a11yLabel, run: putAway.onPress }]
      : [
          { name: 'now', label: putAway.now.label, run: putAway.now.onPress },
          {
            name: 'never',
            label: putAway.never.label,
            run: putAway.never.onPress,
          },
        ]
  return {
    accessibilityActions: actions.map(({ name, label }) => ({ name, label })),
    onAccessibilityAction: (e: AccessibilityActionEvent) =>
      actions.find((a) => a.name === e.nativeEvent.actionName)?.run(),
  }
}

/**
 * The card's top right: × or 「…」 on a faint round ground, the same on every card. It comes a
 * moment after the card and cannot be pressed before, so a finger pressing on does not put the
 * next card away too. It is laid over the card, so pressing it never presses the card. The menu
 * of 「…」 opens under it, at the card's right edge; on iOS it is the OS menu (UIMenu).
 */
function CardCorner({
  putAway,
  menuOpen,
}: {
  readonly putAway: CardPutAway
  readonly menuOpen?: boolean
}) {
  const { colors, reduceMotion } = useTheme()
  const pill = usePillColor()
  const center = useCornerCenter()
  const [open, setOpen] = useState(menuOpen ?? false)
  const [ready, setReady] = useState(menuOpen ?? false)
  const fade = useRef(new Animated.Value(menuOpen ? 1 : 0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the card comes
  useEffect(() => {
    if (ready) return
    const anim = Animated.timing(fade, {
      toValue: 1,
      delay: cornerDelayMs,
      duration: reduceMotion ? 0 : 200,
      useNativeDriver: false,
    })
    anim.start(({ finished }) => {
      if (finished) setReady(true)
    })
    return () => anim.stop()
  }, [])
  const top = center.top - cornerHit / 2
  const right = center.right - cornerHit / 2
  const menu = putAway.type === 'menu'
  return (
    <>
      <Animated.View
        pointerEvents={ready ? 'auto' : 'none'}
        style={{ position: 'absolute', top, right, opacity: fade }}
      >
        <Pressable
          onPress={
            putAway.type === 'close'
              ? putAway.onPress
              : () => setOpen((o) => !o)
          }
          accessibilityRole="button"
          accessibilityLabel={
            putAway.type === 'close' ? putAway.a11yLabel : 'その他の操作'
          }
          accessibilityHint={
            putAway.type === 'menu'
              ? `${putAway.now.label}、${putAway.never.label}`
              : undefined
          }
          accessibilityState={menu ? { expanded: open } : undefined}
          style={{
            width: cornerHit,
            height: cornerHit,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {({ pressed }) => (
            <View
              style={{
                width: cornerSize,
                height: cornerSize,
                borderRadius: cornerSize / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed || open ? colors.rule : pill,
              }}
            >
              <Icon
                name={menu ? 'more' : 'close'}
                size={menu ? 18 : 16}
                color={pressed || open ? 'ink' : 'inkSecondary'}
              />
            </View>
          )}
        </Pressable>
      </Animated.View>
      {putAway.type === 'menu' && open ? (
        <MenuPanel
          title={putAway.title}
          items={[
            { label: putAway.now.label, onPress: putAway.now.onPress },
            {
              label: putAway.never.label,
              note: putAway.never.note,
              section: true,
              onPress: putAway.never.onPress,
            },
          ]}
          onDone={() => setOpen(false)}
          style={{ top: top + cornerHit + 4, right: 0 }}
        />
      ) : null}
    </>
  )
}

/**
 * The shell every card on the paper shares (the top of 日々, the album entrances on カレンダー). The
 * first line is the running head (柱), as at the top of a book's page: a small label on the left,
 * and, when the card can be put away, × or 「…」 at the top right (CardCorner). A card with
 * somewhere to go opens when the whole card is pressed, so no card needs a separate 読む or 見る;
 * the arrow at its right says it opens, and a card without it is answered or read where it is.
 */
export function CardShell({
  head,
  putAway,
  menuOpen,
  onOpen,
  a11yLabel,
  a11yHint,
  children,
}: {
  readonly head: string
  readonly putAway?: CardPutAway
  /** Draw the menu of 「…」 open (the gallery). */
  readonly menuOpen?: boolean
  readonly onOpen?: () => void
  /** What VoiceOver reads for a card that opens, when its words alone do not say it. */
  readonly a11yLabel?: string
  readonly a11yHint?: string
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const center = useCornerCenter()
  const box = {
    backgroundColor: colors.surface,
    borderRadius: radius.radiusSlip,
    padding: s('space4'),
    gap: s('space3'),
  }
  // Long heads and large text wrap before the corner, never under it: from the content's right
  // edge to the circle's left edge, and the card's gap.
  const reserve = putAway
    ? center.right + cornerSize / 2 - s('space4') + s('space3')
    : 0
  const content = (
    <>
      <Text
        variant="caption"
        color="inkSecondary"
        style={{ paddingRight: reserve }}
        // A card that does not open is not one element, so its head carries the actions.
        {...(onOpen ? {} : putAwayA11y(putAway))}
      >
        {head}
      </Text>
      {onOpen ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <View style={{ flex: 1, gap: s('space3') }}>{children}</View>
          <Icon name="forward" size={forwardSize} color="inkSecondary" />
        </View>
      ) : (
        children
      )}
    </>
  )
  return (
    <View>
      {onOpen ? (
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={a11yLabel}
          accessibilityHint={a11yHint}
          {...putAwayA11y(putAway)}
          style={box}
        >
          {content}
        </Pressable>
      ) : (
        <View style={box}>{content}</View>
      )}
      {/* Laid over the card, not inside it: a button never holds another button, pressing it
          never presses the card, and VoiceOver reaches it after the card. */}
      {putAway ? <CardCorner putAway={putAway} menuOpen={menuOpen} /> : null}
    </View>
  )
}

/** From this many characters beside 取り消す, the line goes above it instead. */
const receiptMinChars = 4

/**
 * What is left of a card put away for good (好みに入れない, もう出さない): one line saying so,
 * and 取り消す. It stays until 日々 is next opened, and the next card waits for it. A long name is
 * wrapped, never cut; 取り消す stays on one line at the right, on the words' middle, and goes
 * under them at the right when the words would have fewer than four characters beside it.
 * VoiceOver reads the line when it comes.
 */
export function CardReceipt({
  text,
  onUndo,
}: {
  readonly text: string
  readonly onUndo: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const [width, setWidth] = useState(0)
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(text)
  }, [text])
  const gap = s('space4')
  const undoWidth = emWidth('取り消す') * 13 * scale
  const room = width - s('space4') * 2 - gap - undoWidth
  const stacked = width > 0 && room < receiptMinChars * 13 * scale
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
        paddingHorizontal: s('space4'),
        paddingVertical: s('space1'),
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        gap: stacked ? 0 : gap,
      }}
    >
      <Text
        variant="footnote"
        color="inkSecondary"
        style={{
          flex: stacked ? undefined : 1,
          paddingTop: stacked ? s('space3') : 0,
        }}
      >
        {text}
      </Text>
      <TextLink
        onPress={onUndo}
        style={{
          minHeight: 44,
          justifyContent: 'center',
          alignSelf: stacked ? 'flex-end' : 'auto',
        }}
      >
        取り消す
      </TextLink>
    </View>
  )
}

/**
 * What a card says, in the roles every card keeps: the title in mincho (見出しは明朝) and the
 * note under it in the OS face, held together as one heading group; anything after the words
 * (prints, stamps) follows at the next step.
 * @returns The words.
 */
export function CardWords({
  title,
  note,
  children,
}: {
  readonly title: string
  readonly note?: string
  readonly children?: ReactNode
}) {
  const s = useSpace()
  const words = (
    <HeadingGroup>
      <Text variant="heading">{title}</Text>
      {note ? (
        <Text variant="footnote" color="inkSecondary">
          {note}
        </Text>
      ) : null}
    </HeadingGroup>
  )
  if (!children) return words
  return (
    <View style={{ gap: s('space2') }}>
      {words}
      {children}
    </View>
  )
}

/** From this text size the lead goes above the words, so the words keep the card's width. */
const stackScale = 1.6

/**
 * Width of the column on the left of a card. Every lead (a print, a stamp, the small album) is
 * centered on it, so every card's words start at the same place and keep the room for a
 * one-line title. A round stamp's ring reaches a little past it, as a circle looks smaller than
 * a square print of the same width.
 */
export const cardLeadWidth = 60

/**
 * A lead (a print, stamps, the small album) beside the card's words. The lead, the words and
 * the arrow share one middle line; at very large text the lead goes above the words.
 */
export function CardRow({
  lead,
  children,
}: {
  readonly lead: ReactNode
  readonly children: ReactNode
}) {
  const s = useSpace()
  const scale = useTextScale()
  if (scale >= stackScale) {
    return (
      <View style={{ gap: s('space3'), alignItems: 'flex-start' }}>
        {lead}
        {children}
      </View>
    )
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: s('space3'),
        alignItems: 'center',
      }}
    >
      <View style={{ width: cardLeadWidth, alignItems: 'center' }}>{lead}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  )
}
