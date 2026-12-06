import { radius } from '@hinami/design'
import { type ReactNode, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import { HeadAction } from './Controls'
import { Icon } from './Icon'
import { PlaceName } from './PlaceName'
import { HeadingGroup } from './Screen'
import { Text } from './Text'

/** The word that puts a card away, and what it does. */
export interface CardDismissSpec {
  /** あとで, 閉じる or もう出さない. */
  readonly label: string
  /** A fuller label for VoiceOver (この楽しみを、もう出さない). */
  readonly a11yLabel?: string
  readonly onPress: () => void
}

/**
 * The word that puts a card away, at the right of the card's first line (the running head,
 * 柱). It is drawn after the card's content so VoiceOver reads it last, and its hit area reaches
 * the card's top and right edges (44pt or more).
 */
function CardDismiss({
  spec,
  onWidth,
}: {
  readonly spec: CardDismissSpec
  readonly onWidth: (w: number) => void
}) {
  const s = useSpace()
  const pad = s('space4')
  return (
    <View
      onLayout={(e) => onWidth(e.nativeEvent.layout.width)}
      style={{ position: 'absolute', top: pad, right: pad }}
    >
      <HeadAction
        label={spec.label}
        a11yLabel={spec.a11yLabel}
        onPress={spec.onPress}
        hitSlop={{ top: pad, right: pad, bottom: s('space3'), left: pad }}
      />
    </View>
  )
}

/**
 * The shell every card on the paper shares (the top of 日々, the album entrances on 暦). The
 * first line is the running head (柱), as at the top of a book's page: a small label on the left
 * and, when the card can be put away, the word for it on the right (閉じる系は右). A card with
 * somewhere to go opens when the whole card is pressed, so no card needs a separate 読む or 見る;
 * the arrow at its right says it opens, and a card without it is answered or read where it is.
 */
export function CardShell({
  head,
  dismiss,
  onOpen,
  a11yLabel,
  a11yHint,
  children,
}: {
  /** The running head: words, or a place (with its pin) followed by words. */
  readonly head: string | { readonly place: string; readonly rest?: string }
  readonly dismiss?: CardDismissSpec
  readonly onOpen?: () => void
  /** What VoiceOver reads for a card that opens, when its words alone do not say it. */
  readonly a11yLabel?: string
  readonly a11yHint?: string
  readonly children: ReactNode
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const [reserve, setReserve] = useState(0)
  const box = {
    backgroundColor: colors.surface,
    borderRadius: radius.radiusSlip,
    padding: s('space4'),
    gap: s('space3'),
  }
  const content = (
    <>
      {typeof head === 'string' ? (
        <Text
          variant="caption"
          color="inkSecondary"
          // Long heads and large text wrap under the word on the right, never beneath it.
          style={{ paddingRight: dismiss ? reserve + s('space3') : 0 }}
        >
          {head}
        </Text>
      ) : (
        <PlaceName
          name={head.place}
          rest={head.rest}
          variant="caption"
          color="inkSecondary"
          style={{ paddingRight: dismiss ? reserve + s('space3') : 0 }}
        />
      )}
      {onOpen ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <View style={{ flex: 1, gap: s('space3') }}>{children}</View>
          <Icon name="forward" size={14} color="inkSecondary" />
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
          style={box}
        >
          {content}
        </Pressable>
      ) : (
        <View style={box}>{content}</View>
      )}
      {/* Laid over the card, not inside it: a button never holds another button, and VoiceOver
          reaches it after the card. */}
      {dismiss ? <CardDismiss spec={dismiss} onWidth={setReserve} /> : null}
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
  place,
  children,
}: {
  readonly title: string
  readonly note?: string
  /** A place that ends the note, shown with its pin (ブレンド · 喫茶 ゆげ). */
  readonly place?: string
  readonly children?: ReactNode
}) {
  const s = useSpace()
  const words = (
    <HeadingGroup>
      <Text variant="heading">{title}</Text>
      {place ? (
        <PlaceName
          name={place}
          lead={note ? `${note} · ` : undefined}
          variant="footnote"
          color="inkSecondary"
        />
      ) : note ? (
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
