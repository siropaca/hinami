/**
 * Design studies of the card on top of 日々 when a card can be put away in two ways: for now
 * (あとで, 閉じる) and for good (答えない, もう出さない). Each study is a whole system that every
 * card type follows, drawn here for the gallery only; the chosen one replaces TopCard.
 */
import { radius, stampSize, withAlpha } from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { type ReactNode, useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { CardRow, CardWords } from '../../components/Card'
import { HeadAction, TextLink } from '../../components/Controls'
import { FeelingRow } from '../../components/FeelingStamp'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { Screen } from '../../components/Screen'
import { AchievementStamp } from '../../components/Stamp'
import { Text } from '../../components/Text'
import { AlbumNotice } from '../../screens/days/AlbumEntrance'
import type { TopCardVM } from '../../screens/types'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'

/** The five systems drawn in the gallery. */
export type CardStudy = 'a' | 'b' | 'c' | 'd' | 'e'

/** Names of the studies, as in the gallery titles. */
export const cardStudyName: Readonly<Record<CardStudy, string>> = {
  a: '柱に並べる',
  b: '柱と脚',
  c: '片付けてから選ぶ',
  d: '「…」にまとめる',
  e: '半券',
}

/** One way to put a card away. */
interface PutAway {
  /** The short word (あとで, 答えない). */
  readonly label: string
  /** The word that says what it does, where there is room (この品は答えない). */
  readonly long: string
  /** What VoiceOver reads. */
  readonly a11y: string
  /** The one line left after it (あとで、また聞きます。). */
  readonly receipt: string
}

/** What every card is made of, whatever the system draws around it. */
interface CardSpec {
  readonly head: string
  readonly opens: boolean
  /** The lead and the words (and the four answers of the question). */
  readonly body: ReactNode
  /** Put away for now. */
  readonly later: PutAway
  /** Put away for good, when the card has it. */
  readonly never?: PutAway
  /** d: what VoiceOver reads for 「…」 (特製醤油らーめんの操作). */
  readonly moreA11y?: string
}

/**
 * Reads a top card as the parts every study draws.
 * @param card - The card.
 * @param answers - The four answers, for the question (kept by the caller).
 * @returns The parts.
 */
function specOf(card: TopCardVM, answers: ReactNode): CardSpec {
  const close: PutAway = {
    label: '閉じる',
    long: '閉じる',
    a11y: '閉じる',
    receipt: '閉じました。',
  }
  switch (card.type) {
    case 'feeling': {
      const name = card.question.replace(/は、いかがでしたか？$/, '')
      return {
        head: card.note,
        opens: false,
        moreA11y: `${name}の操作`,
        body: (
          <>
            <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
              <CardWords title={card.question} note={card.aside} />
            </CardRow>
            {answers}
          </>
        ),
        later: {
          label: 'あとで',
          long: 'あとで',
          a11y: 'あとで',
          receipt: 'この問いは、いまは閉じました。',
        },
        never: {
          label: '好みに入れない',
          long: '好みに入れない',
          a11y: `${name}を好みに入れない`,
          receipt: `${name}は、好みに入れません。`,
        },
      }
    }
    case 'yearly':
      return {
        head: '毎年の楽しみ',
        opens: true,
        moreA11y: 'この楽しみの操作',
        body: (
          <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
            <CardWords title={card.title} note={card.note} />
          </CardRow>
        ),
        later: { ...close, receipt: '今日は閉じました。' },
        never: {
          label: 'もう出さない',
          long: 'この楽しみは、もう出さない',
          a11y: 'この楽しみを、もう出さない',
          receipt: 'この楽しみは、もう出しません。',
        },
      }
    case 'best':
      return {
        head: `${card.kindName}のページ`,
        opens: true,
        body: (
          <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
            <CardWords
              title="ランキングが替わりました"
              note={`${card.itemName} · ${card.place}`}
            />
          </CardRow>
        ),
        later: close,
      }
    case 'album':
      return {
        head: card.album.title,
        opens: true,
        body: <AlbumNotice album={card.album} />,
        later: { ...close, a11y: 'アルバムの知らせを閉じる' },
      }
    case 'notice':
      return {
        head: 'HINAMI からのお知らせ',
        opens: true,
        body: <CardWords title={card.title} note={card.body} />,
        later: close,
      }
    case 'lateAchievements':
      return {
        head: 'しるし',
        opens: true,
        body: (
          <CardRow
            lead={
              <AchievementStamp
                shape={card.stamp.shape}
                size={stampSize.stampCard}
                subject={card.stamp.subject}
                date={card.stamp.date}
                bottom={card.stamp.bottom}
                tilt={card.stamp.tilt}
              />
            }
          >
            <CardWords
              title={`しるしを${card.count}つ獲得しました`}
              note={card.note}
            />
          </CardRow>
        ),
        later: close,
      }
    default:
      return {
        head: 'はじめに',
        opens: false,
        body: (
          <CardWords
            title="撮るだけで残ります"
            note="下の金の丸を押すと、カメラが開きます。長く押すと、写真なしで残せます。"
          />
        ),
        later: close,
      }
  }
}

/** The card's paper, shared by every study. */
function usePaper() {
  const { colors } = useTheme()
  const s = useSpace()
  return {
    backgroundColor: colors.surface,
    borderRadius: radius.radiusSlip,
    padding: s('space4'),
    gap: s('space3'),
  }
}

/**
 * The card's content, pressable as a whole when it opens (with the arrow on its right).
 * @returns The content.
 */
function Content({
  spec,
  head,
}: {
  readonly spec: CardSpec
  readonly head: ReactNode
}) {
  const s = useSpace()
  const body = spec.opens ? (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      <View style={{ flex: 1, gap: s('space3') }}>{spec.body}</View>
      <Icon name="forward" size={14} color="inkSecondary" />
    </View>
  ) : (
    spec.body
  )
  const inner = (
    <View style={{ gap: s('space3') }}>
      {head}
      {body}
    </View>
  )
  if (!spec.opens) return inner
  return (
    <Pressable accessibilityRole="button" onPress={() => {}}>
      {inner}
    </Pressable>
  )
}

/**
 * The running head's label, leaving room on the right for the words laid over it.
 * @returns The label.
 */
function HeadLabel({
  text,
  reserve,
}: {
  readonly text: string
  readonly reserve: number
}) {
  return (
    <Text
      variant="caption"
      color="inkSecondary"
      style={{ paddingRight: reserve }}
    >
      {text}
    </Text>
  )
}

/**
 * Words laid over the top right of the card (after the content, so VoiceOver reads them last).
 * @returns The words.
 */
function HeadWords({
  words,
  onWidth,
}: {
  readonly words: readonly PutAway[]
  readonly onWidth: (w: number) => void
}) {
  const s = useSpace()
  const pad = s('space4')
  return (
    <View
      onLayout={(e) => onWidth(e.nativeEvent.layout.width)}
      style={{
        position: 'absolute',
        top: pad,
        right: pad,
        flexDirection: 'row',
        gap: s('space5'),
      }}
    >
      {words.map((w) => (
        <HeadAction
          key={w.label}
          label={w.label}
          a11yLabel={w.a11y}
          onPress={() => {}}
          hitSlop={{
            top: pad,
            right: s('space3'),
            bottom: s('space3'),
            left: s('space3'),
          }}
        />
      ))}
    </View>
  )
}

/**
 * The one line a card leaves after it is put away: what happened, and 取り消す (and, in c, the
 * stronger choice).
 * @returns The line.
 */
export function Receipt({
  text,
  links,
  footnote,
}: {
  readonly text: string
  readonly links: readonly string[]
  /** Said once, the first time: where it can be undone later. */
  readonly footnote?: string
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
        paddingHorizontal: s('space4'),
        paddingVertical: s('space3'),
        gap: s('space1'),
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: s('space4'),
          rowGap: s('space2'),
        }}
      >
        <Text variant="footnote" color="inkSecondary" style={{ flexShrink: 1 }}>
          {text}
        </Text>
        <View
          style={{ flexDirection: 'row', gap: s('space4'), marginLeft: 'auto' }}
        >
          {links.map((l) => (
            <TextLink key={l} onPress={() => {}}>
              {l}
            </TextLink>
          ))}
        </View>
      </View>
      {footnote ? (
        <Text variant="caption" color="inkSecondary">
          {footnote}
        </Text>
      ) : null}
    </View>
  )
}

/** a. 柱に並べる: both words at the right of the running head, the lasting one first. */
function CardA({ spec }: { readonly spec: CardSpec }) {
  const s = useSpace()
  const paper = usePaper()
  const [reserve, setReserve] = useState(0)
  const words = spec.never ? [spec.never, spec.later] : [spec.later]
  return (
    <View>
      <View style={paper}>
        <Content
          spec={spec}
          head={<HeadLabel text={spec.head} reserve={reserve + s('space3')} />}
        />
      </View>
      <HeadWords words={words} onWidth={setReserve} />
    </View>
  )
}

/**
 * b. 柱と脚: for now at the right of the running head, as now; for good at the foot of the card,
 * under a rule, at the right, in the words that say what it does.
 */
function CardB({ spec }: { readonly spec: CardSpec }) {
  const { colors } = useTheme()
  const s = useSpace()
  const paper = usePaper()
  const [reserve, setReserve] = useState(0)
  return (
    <View>
      <View style={paper}>
        <Content
          spec={spec}
          head={<HeadLabel text={spec.head} reserve={reserve + s('space3')} />}
        />
        {spec.never ? (
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: colors.rule,
              paddingTop: s('space3'),
              marginTop: s('space1'),
              alignItems: 'flex-end',
            }}
          >
            <HeadAction
              label={spec.never.long}
              a11yLabel={spec.never.a11y}
              onPress={() => {}}
              hitSlop={{
                top: s('space3'),
                right: s('space4'),
                bottom: s('space4'),
                left: s('space4'),
              }}
            />
          </View>
        ) : null}
      </View>
      <HeadWords words={[spec.later]} onWidth={setReserve} />
    </View>
  )
}

/**
 * c. 片付けてから選ぶ: one word on the card; once it is pressed, the line left behind offers the
 * lasting choice and 取り消す.
 */
function CardC({ spec }: { readonly spec: CardSpec }) {
  return <CardA spec={{ ...spec, never: undefined }} />
}

/**
 * d. 「…」にまとめる: the word that puts the card away stays at the right end of the running head
 * on every card; on its left, the card that has more to offer has 「…」 in the pale ink, as the
 * item's 「…」 on 食事の詳細. The question's 「…」 is that item's 「…」 (直す, 好みに入れない,
 * この品を消す); 毎年の楽しみ's holds この楽しみは、もう出さない.
 */
function CardD({
  spec,
  menu,
}: {
  readonly spec: CardSpec
  readonly menu?: readonly string[]
}) {
  const s = useSpace()
  const paper = usePaper()
  const [reserve, setReserve] = useState(0)
  const pad = s('space4')
  return (
    <View style={{ zIndex: 1 }}>
      <View style={paper}>
        <Content
          spec={spec}
          head={<HeadLabel text={spec.head} reserve={reserve + s('space3')} />}
        />
      </View>
      <View
        onLayout={(e) => setReserve(e.nativeEvent.layout.width)}
        style={{
          position: 'absolute',
          top: pad,
          right: pad,
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space5'),
        }}
      >
        {spec.never ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={spec.moreA11y}
            hitSlop={{
              top: pad,
              bottom: s('space3'),
              left: s('space3'),
              right: s('space2'),
            }}
            style={{ height: 16, justifyContent: 'center' }}
          >
            <Icon name="more" size={20} color="inkSecondary" />
          </Pressable>
        ) : null}
        <HeadAction
          label={spec.later.label}
          a11yLabel={spec.later.a11y}
          onPress={() => {}}
          hitSlop={{
            top: pad,
            right: pad,
            bottom: s('space3'),
            left: s('space2'),
          }}
        />
      </View>
      {menu ? <StudyMenu items={menu} /> : null}
    </View>
  )
}

/**
 * The menu under 「…」 (as the OS's pull-down menu).
 * @returns The open menu.
 */
function StudyMenu({ items }: { readonly items: readonly string[] }) {
  const s = useSpace()
  return (
    <Glass
      style={{
        position: 'absolute',
        top: s('space4') + 26,
        right: s('space2'),
        minWidth: 236,
        borderRadius: 14,
        paddingVertical: 6,
        overflow: 'hidden',
      }}
    >
      {items.map((it) => (
        <View
          key={it}
          style={{
            minHeight: 44,
            paddingHorizontal: 16,
            justifyContent: 'center',
          }}
        >
          <Text variant="body">{it}</Text>
        </View>
      ))}
    </Glass>
  )
}

/** Radius of the notches cut where the stub tears off. */
const notch = 8

/**
 * e. 半券: the card is a ticket. Above the perforation, what the card says; below it, the stub
 * with what to do with the card itself (for good on the left, for now on the right).
 */
function CardE({ spec }: { readonly spec: CardSpec }) {
  const { colors } = useTheme()
  const s = useSpace()
  const paper = usePaper()
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
      }}
    >
      <View
        style={{
          ...paper,
          backgroundColor: 'transparent',
          paddingBottom: s('space4'),
        }}
      >
        <Content
          spec={spec}
          head={<HeadLabel text={spec.head} reserve={0} />}
        />
      </View>
      <View style={{ height: 0, justifyContent: 'center' }}>
        <View
          style={{
            marginHorizontal: notch + 4,
            borderTopWidth: 1.5,
            borderStyle: 'dashed',
            borderTopColor: withAlpha(colors.inkSecondary, 0.55),
          }}
        />
        {[{ left: -notch }, { right: -notch }].map((side) => (
          <View
            key={Object.keys(side)[0]}
            style={{
              position: 'absolute',
              ...side,
              width: notch * 2,
              height: notch * 2,
              borderRadius: notch,
              backgroundColor: colors.paper,
            }}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: s('space4'),
          rowGap: s('space2'),
          paddingHorizontal: s('space4'),
          paddingVertical: s('space3'),
        }}
      >
        {spec.never ? (
          <HeadAction
            label={spec.never.long}
            a11yLabel={spec.never.a11y}
            onPress={() => {}}
          />
        ) : (
          <View />
        )}
        <View style={{ marginLeft: 'auto' }}>
          <HeadAction
            label={spec.later.label}
            a11yLabel={spec.later.a11y}
            onPress={() => {}}
          />
        </View>
      </View>
    </View>
  )
}

/**
 * The four answers struck through with one thin line of ink, as a blank left on purpose on a
 * paper form (the moment 答えない is pressed, before the card folds).
 * @returns The struck answers.
 */
function Struck({ children }: { readonly children: ReactNode }) {
  const { colors } = useTheme()
  const [size, setSize] = useState({ w: 0, h: 0 })
  return (
    <View
      onLayout={(e) =>
        setSize({
          w: e.nativeEvent.layout.width,
          h: e.nativeEvent.layout.height,
        })
      }
    >
      <View style={{ opacity: 0.35 }}>{children}</View>
      <Svg
        width={size.w}
        height={size.h}
        style={{ position: 'absolute', left: 0, top: 0 }}
        pointerEvents="none"
      >
        <Line
          x1={2}
          y1={size.h - 2}
          x2={size.w - 2}
          y2={2}
          stroke={colors.inkSecondary}
          strokeWidth={1.25}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  )
}

/**
 * One top card drawn in a study, with the four answers kept here so pressing one fills it.
 * @returns The card.
 */
export function StudyCard({
  study,
  card,
  menu,
  struck,
}: {
  readonly study: CardStudy
  readonly card: TopCardVM
  /** d only: draw the menu under 「…」 open. */
  readonly menu?: readonly string[]
  /** Draw the moment 答えない is pressed: the answers struck through. */
  readonly struck?: boolean
}) {
  const [picked, setPicked] = useState<Feeling>()
  const row = <FeelingRow value={picked} onChange={setPicked} />
  const answers = struck ? <Struck>{row}</Struck> : row
  const spec = specOf(card, answers)
  switch (study) {
    case 'a':
      return <CardA spec={spec} />
    case 'b':
      return <CardB spec={spec} />
    case 'c':
      return <CardC spec={spec} />
    case 'd':
      return <CardD spec={spec} menu={menu} />
    default:
      return <CardE spec={spec} />
  }
}

/**
 * What the line left after a card says, in each study.
 * @returns The line, or nothing when the card simply leaves.
 */
function ReceiptOf({
  study,
  card,
}: {
  readonly study: CardStudy
  readonly card: TopCardVM
}) {
  const spec = specOf(card, null)
  if (!spec.never) return null
  if (study === 'c')
    return (
      <Receipt
        text={spec.later.receipt}
        links={[spec.never.label, '取り消す']}
      />
    )
  return <Receipt text={spec.never.receipt} links={['取り消す']} />
}

/**
 * A caption over a card in the sheet.
 * @returns The caption.
 */
function Caption({ children }: { readonly children: string }) {
  return (
    <Text variant="caption" color="inkSecondary">
      {children}
    </Text>
  )
}

/**
 * The sheet of one study: the question, 毎年の楽しみ (both with two ways to put away), a card
 * with one, and the line each leaves behind.
 * @returns The sheet.
 */
export function CardStudySheet({
  study,
  cards,
}: {
  readonly study: CardStudy
  readonly cards: readonly TopCardVM[]
}) {
  const s = useSpace()
  const scale = useTextScale()
  const feeling = cards.find((c) => c.type === 'feeling')
  const yearly = cards.find((c) => c.type === 'yearly')
  const best = cards.find((c) => c.type === 'best')
  const hint = cards.find((c) => c.type === 'hint')
  const rows: { label: string; node: ReactNode }[] = []
  if (feeling) {
    rows.push({
      label: '好みの1問',
      node: <StudyCard study={study} card={feeling} />,
    })
    if (study !== 'c')
      rows.push({
        label: '「好みに入れない」を押した瞬間 (4 つの印に斜線)',
        node: <StudyCard study={study} card={feeling} struck />,
      })
    rows.push({
      label: study === 'c' ? '「あとで」を押したあと' : '畳んだあとの 1 行',
      node: <ReceiptOf study={study} card={feeling} />,
    })
  }
  if (yearly)
    rows.push({
      label:
        study === 'd' ? '毎年の楽しみ (「…」を開いたところ)' : '毎年の楽しみ',
      node: (
        <StudyCard
          study={study}
          card={yearly}
          menu={study === 'd' ? ['この楽しみは、もう出さない'] : undefined}
        />
      ),
    })
  if (best && scale < 1.3)
    rows.push({
      label: 'ランキングが替わりました',
      node: <StudyCard study={study} card={best} />,
    })
  if (hint && scale < 1.3)
    rows.push({
      label: 'はじめてのヒント',
      node: <StudyCard study={study} card={hint} />,
    })
  return (
    <Screen withChrome={false} topSpace={16}>
      <View style={{ gap: s('space6') }}>
        {rows.map((r) => (
          <View key={r.label} style={{ gap: s('space2') }}>
            <Caption>{r.label}</Caption>
            {r.node}
          </View>
        ))}
      </View>
    </Screen>
  )
}
