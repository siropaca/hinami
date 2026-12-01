import {
  quietMotion,
  radius,
  stampSize,
  textStyles,
  unitGap,
} from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  GlassIconButton,
  GlassSegments,
  HeadAction,
  TextLink,
} from '../components/Controls'
import { FeelingRow } from '../components/FeelingStamp'
import { ItemThumb } from '../components/ItemThumb'
import { SymbolMark, Wordmark } from '../components/Logo'
import { FadeIn, PressableScale } from '../components/Motion'
import { PhotoCorners } from '../components/PhotoCorners'
import { HeadingGroup, Screen, useContentWidth } from '../components/Screen'
import { AchievementStamp, DateStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import { AlbumEntrance } from './days/AlbumEntrance'
import type { DaysVM, DayVM, MealRowVM, TopCardVM } from './types'

/** The three ways to look at 日々. */
export type DaysView = 'day' | 'calendar' | 'map'

/** Header of 日々: the wordmark, the view switcher and settings. */
export function DaysHeader({
  view,
  onView,
  onSettings,
}: {
  readonly view: DaysView
  readonly onView?: (v: DaysView) => void
  readonly onSettings?: () => void
}) {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 52 }}
    >
      <View style={{ flex: 1 }}>
        <Wordmark height={19} />
      </View>
      <GlassSegments
        items={[
          { key: 'day', icon: 'viewDays', label: '日' },
          { key: 'calendar', icon: 'calendar', label: '暦' },
          { key: 'map', icon: 'map', label: '地図' },
        ]}
        value={view}
        onChange={onView}
      />
      <GlassIconButton icon="settings" label="設定" onPress={onSettings} />
    </View>
  )
}

/** Handlers of the top card. */
export interface TopCardHandlers {
  readonly onFeeling?: (itemId: string, f: Feeling) => void
  readonly onOpen?: (card: TopCardVM) => void
  readonly onClose?: (card: TopCardVM) => void
}

/** How long a card put away for good stays as a one-line undo (ms). */
const undoMs = 4000

/** The word that puts a card away, and what it does. */
interface CardDismissSpec {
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
 * The shell every top card shares. The first line is the running head (柱), as at the top of a
 * book's page: a small label on the left and, when the card can be put away, the word for it on
 * the right (閉じる系は右). A card with somewhere to go opens when the whole card is pressed, so
 * no card needs a separate 読む or 見る.
 */
function CardShell({
  head,
  dismiss,
  onOpen,
  children,
}: {
  readonly head: string
  readonly dismiss?: CardDismissSpec
  readonly onOpen?: () => void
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
      <Text
        variant="caption"
        color="inkSecondary"
        // Long heads and large text wrap under the word on the right, never beneath it.
        style={{ paddingRight: dismiss ? reserve + s('space3') : 0 }}
      >
        {head}
      </Text>
      {children}
    </>
  )
  return (
    <View>
      {onOpen ? (
        <Pressable onPress={onOpen} accessibilityRole="button" style={box}>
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

/** A thumbnail (or stamps) beside the card's words. */
function CardRow({
  lead,
  children,
}: {
  readonly lead: ReactNode
  readonly children: ReactNode
}) {
  const s = useSpace()
  return (
    <View
      style={{ flexDirection: 'row', gap: s('space3'), alignItems: 'center' }}
    >
      {lead}
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
    </View>
  )
}

/** The single card at the top of 日々 (気持ちの1問, お知らせ, アルバム ...). */
export function TopCard({
  card,
  onFeeling,
  onOpen,
  onClose,
}: { readonly card: TopCardVM } & TopCardHandlers) {
  const { colors } = useTheme()
  const s = useSpace()
  const [picked, setPicked] = useState<Feeling>()
  // もう出さない cannot be taken back later, so the card first folds into one line with 取り消す.
  const [leaving, setLeaving] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: the timer only follows leaving
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => onClose?.(card), undoMs)
    return () => clearTimeout(t)
  }, [leaving])
  if (card.type === 'feeling') {
    return (
      <CardShell
        head={card.note}
        dismiss={{ label: 'あとで', onPress: () => onClose?.(card) }}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <Text variant="heading">{card.question}</Text>
        </CardRow>
        <FeelingRow
          value={picked}
          onChange={(f) => {
            if (picked) return
            setPicked(f)
            // Let the ink settle in the stamp, then the card leaves.
            setTimeout(() => onFeeling?.(card.itemId, f), 400)
          }}
        />
      </CardShell>
    )
  }
  if (card.type === 'notice') {
    return (
      <CardShell
        head="HINAMI からのお知らせ"
        dismiss={{ label: '閉じる', onPress: () => onClose?.(card) }}
        onOpen={() => onOpen?.(card)}
      >
        <HeadingGroup>
          <Text variant="heading">{card.title}</Text>
          <Text variant="footnote" color="inkSecondary">
            {card.body}
          </Text>
        </HeadingGroup>
      </CardShell>
    )
  }
  if (card.type === 'best') {
    return (
      <CardShell
        head={`${card.kindName}のページ`}
        dismiss={{ label: '閉じる', onPress: () => onClose?.(card) }}
        onOpen={() => onOpen?.(card)}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <Text variant="heading">ランキングが替わりました</Text>
          <Text variant="footnote" color="inkSecondary">
            {`${card.itemName} · ${card.place}`}
          </Text>
        </CardRow>
      </CardShell>
    )
  }
  if (card.type === 'album') {
    return (
      // The same closed album that stands in the calendar at the turn of the season, under the
      // same running head as the other cards (the album itself is the surface).
      <View style={{ gap: s('space2') }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: s('space3'),
          }}
        >
          <Text
            variant="caption"
            color="inkSecondary"
            style={{ flexShrink: 1 }}
          >
            アルバム
          </Text>
          <HeadAction
            label="閉じる"
            a11yLabel="アルバムの知らせを閉じる"
            onPress={() => onClose?.(card)}
          />
        </View>
        <AlbumEntrance
          album={{
            id: card.id,
            title: card.title,
            note: card.note,
            thumbs: card.photos.map((p) => ({ itemId: p.id, photo: p })),
          }}
          onOpen={() => onOpen?.(card)}
        />
      </View>
    )
  }
  if (card.type === 'yearly') {
    if (leaving) {
      return (
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.radiusSlip,
            paddingHorizontal: s('space4'),
            paddingVertical: s('space3'),
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: s('space3'),
          }}
        >
          <Text
            variant="footnote"
            color="inkSecondary"
            style={{ flexShrink: 1 }}
          >
            この楽しみは、もう出しません。
          </Text>
          <TextLink onPress={() => setLeaving(false)}>取り消す</TextLink>
        </View>
      )
    }
    return (
      <CardShell
        head="毎年の楽しみ"
        dismiss={{
          label: 'もう出さない',
          a11yLabel: 'この楽しみを、もう出さない',
          onPress: () => setLeaving(true),
        }}
        onOpen={() => onOpen?.(card)}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <Text variant="heading">{card.title}</Text>
          <Text variant="footnote" color="inkSecondary">
            {card.note}
          </Text>
        </CardRow>
      </CardShell>
    )
  }
  if (card.type === 'lateAchievements') {
    return (
      <CardShell
        head="しるし"
        dismiss={{ label: '閉じる', onPress: () => onClose?.(card) }}
        onOpen={() => onOpen?.(card)}
      >
        <CardRow
          lead={
            <View style={{ flexDirection: 'row' }}>
              {card.stamps.map((st, i) => (
                <View key={st.id} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                  <AchievementStamp
                    shape={st.shape}
                    size={stampSize.stampCard}
                    top={st.top}
                    date={st.date}
                    bottom={st.bottom}
                    tilt={st.tilt}
                  />
                </View>
              ))}
            </View>
          }
        >
          <Text variant="heading">{`しるしを${card.count}つ獲得しました`}</Text>
          <Text variant="footnote" color="inkSecondary">
            新しく加えたしるしの条件を、これまでの記録がもう満たしていました。
          </Text>
        </CardRow>
      </CardShell>
    )
  }
  return (
    <CardShell
      head="はじめに"
      dismiss={{ label: '閉じる', onPress: () => onClose?.(card) }}
    >
      <HeadingGroup>
        <Text variant="heading">撮るだけで残ります</Text>
        <Text variant="footnote" color="inkSecondary">
          下の金の丸を押すと、カメラが開きます。長く押すと、写真なしで残せます。
        </Text>
      </HeadingGroup>
    </CardShell>
  )
}

/** One meal in a day: where and when, then up to three square prints. */
export function MealRow({
  meal,
  onOpen,
  onChooseShop,
}: {
  readonly meal: MealRowVM
  readonly onOpen?: (id: string) => void
  readonly onChooseShop?: (id: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const gap = s('space2')
  const size = Math.floor((width - gap * 2) / 3)
  const stacked = scale >= 1.3
  const label = `${meal.title}、${meal.time}、${meal.thumbs.length + meal.more}品`
  return (
    <View style={{ gap: s('space2') }}>
      <PressableScale
        onPress={() => onOpen?.(meal.id)}
        accessibilityRole="button"
        accessibilityLabel={label}
        scaleTo={0.985}
        style={{ gap: s('space2') }}
      >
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
            {meal.placeType === 'home' ? '家' : meal.title}
          </Text>
          <Text
            variant="caption"
            color="inkSecondary"
            numberOfLines={1}
            style={{ flexShrink: 0 }}
          >
            {[meal.time, meal.area, meal.hasMealPhoto ? 'お品書き' : undefined]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap }}>
          {meal.thumbs.map((t) => (
            <View key={t.itemId} style={{ width: size, gap: 4 }}>
              <ItemThumb t={t} size={size} showKind />
            </View>
          ))}
        </View>
      </PressableScale>
      {meal.more > 0 ? (
        <Text
          variant="caption"
          color="inkSecondary"
        >{`ほか${meal.more}品`}</Text>
      ) : null}
      {meal.placeType === 'area' && meal.recent ? (
        <TextLink onPress={() => onChooseShop?.(meal.id)}>店を選ぶ</TextLink>
      ) : null}
    </View>
  )
}

/** A day: the heading (今日 · 11月29日 日曜日) and its meals. */
export function DaySection({
  day,
  onOpenMeal,
  onChooseShop,
}: {
  readonly day: DayVM
  readonly onOpenMeal?: (id: string) => void
  readonly onChooseShop?: (id: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <View style={{ gap: s('space3') }}>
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
        {day.meals.map((m) => (
          <MealRow
            key={m.id}
            meal={m}
            onOpen={onOpenMeal}
            onChooseShop={onChooseShop}
          />
        ))}
      </View>
    </View>
  )
}

/**
 * Holds the one card on top of 日々 and hands it over gently: the old card fades and folds
 * away, then the next one rises in (quiet motion).
 */
export function CardSlot({
  card,
  render,
}: {
  readonly card?: TopCardVM
  readonly render: (card: TopCardVM) => ReactNode
}) {
  const { reduceMotion } = useTheme()
  const [shown, setShown] = useState<TopCardVM | undefined>(card)
  const v = useRef(new Animated.Value(card ? 1 : 0)).current
  const height = useRef(new Animated.Value(0)).current
  const measured = useRef(0)
  const [folding, setFolding] = useState(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: react to the card's identity only
  useEffect(() => {
    if (card?.id === shown?.id) return
    const ms = reduceMotion ? 0 : quietMotion.exitMs
    Animated.timing(v, {
      toValue: 0,
      duration: ms,
      easing: Easing.in(Easing.quad),
      useNativeDriver: false,
    }).start(() => {
      if (card) {
        setShown(card)
        Animated.timing(v, {
          toValue: 1,
          duration: reduceMotion ? 0 : quietMotion.enterMs,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start()
        return
      }
      height.setValue(measured.current)
      setFolding(true)
      Animated.timing(height, {
        toValue: 0,
        duration: ms,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }).start(() => setShown(undefined))
    })
  }, [card?.id])
  if (!shown) return null
  const translateY = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : quietMotion.enterRise, 0],
  })
  return (
    <Animated.View
      onLayout={(e) => {
        if (!folding) measured.current = e.nativeEvent.layout.height
      }}
      style={[
        { opacity: v, transform: [{ translateY }] },
        folding ? { height, overflow: 'hidden' } : null,
      ]}
    >
      {render(shown)}
    </Animated.View>
  )
}

/** Props of DaysScreen. */
export interface DaysScreenProps extends TopCardHandlers {
  readonly vm: DaysVM
  readonly view?: DaysView
  readonly onView?: (v: DaysView) => void
  readonly onSettings?: () => void
  readonly onOpenMeal?: (id: string) => void
  readonly onChooseShop?: (id: string) => void
}

/** 日々, the 日 view: today back to the past in one line, with one card on top. */
export function DaysScreen(props: DaysScreenProps) {
  const s = useSpace()
  const { vm } = props
  return (
    <Screen>
      <DaysHeader
        view={props.view ?? 'day'}
        onView={props.onView}
        onSettings={props.onSettings}
      />
      <View style={{ height: s('space4') }} />
      <CardSlot
        card={vm.card}
        render={(card) => (
          <View style={{ paddingBottom: s('space8') }}>
            <TopCard
              key={card.id}
              card={card}
              onFeeling={props.onFeeling}
              onOpen={props.onOpen}
              onClose={props.onClose}
            />
          </View>
        )}
      />
      {vm.days.length === 0 ? <DaysEmpty /> : null}
      <View style={{ gap: s('space10') }}>
        {vm.days.map((d, i) => {
          const month = d.id.slice(0, 7)
          const prevMonth = i > 0 ? vm.days[i - 1]?.id.slice(0, 7) : undefined
          const opens = prevMonth !== undefined && prevMonth !== month
          return (
            <FadeIn key={d.id} index={i} once={`day-${d.id}`}>
              {opens ? <MonthDoor id={d.id} /> : null}
              <DaySection
                day={d}
                onOpenMeal={props.onOpenMeal}
                onChooseShop={props.onChooseShop}
              />
            </FadeIn>
          )
        })}
      </View>
      {vm.since && vm.days.length > 0 ? (
        <Colophon since={vm.since} writer={vm.writer} />
      ) : null}
    </Screen>
  )
}

/**
 * The door of a month in 日々: where the month changes, the Cormorant numeral and a rule open
 * the next section, as a month opens in a bound diary.
 */
export function MonthDoor({ id }: { readonly id: string }) {
  const { colors } = useTheme()
  const s = useSpace()
  const y = Number(id.slice(0, 4))
  const m = Number(id.slice(5, 7))
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${y}年${m}月`}
      style={{ marginBottom: s('space8'), gap: s('space2') }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: unitGap(textStyles.dateDisplay.size),
        }}
      >
        <Text variant="dateDisplay">{String(m)}</Text>
        <Text variant="name">月</Text>
        <Text variant="caption" color="inkSecondary" style={{ marginLeft: 6 }}>
          {String(y)}
        </Text>
      </View>
      <View style={{ height: 1, backgroundColor: colors.ink }} />
    </View>
  )
}

/**
 * The closing box at the very end of 日々, set as the last page of a printed book between double
 * rules (子持ち罫): the symbol, the title, the day it began and who keeps it (no 綴じ手 or 奥付:
 * words most people do not know; the symbol already says who made the book). With only a few records, it still
 * closes the page as the first page of a book.
 */
export function Colophon({
  since,
  writer,
}: {
  readonly since: string
  readonly writer?: string
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const rows: [string, string][] = [
    ['はじまり', since],
    ...(writer ? ([['記した人', writer]] as [string, string][]) : []),
  ]
  const ruled = (top: boolean) => (
    <View style={{ gap: 2 }}>
      <View
        style={{
          height: top ? 1.5 : 1,
          backgroundColor: colors.ink,
          opacity: 0.85,
        }}
      />
      <View
        style={{
          height: top ? 1 : 1.5,
          backgroundColor: colors.ink,
          opacity: 0.85,
        }}
      />
    </View>
  )
  return (
    <View
      accessible
      accessibilityLabel={`ひなみ。はじまり、${since}${writer ? `。記した人、${writer}` : ''}`}
      style={{
        alignSelf: 'center',
        width: 232,
        marginTop: s('space10') + s('space6'),
        gap: s('space3'),
      }}
    >
      {ruled(true)}
      <View style={{ alignItems: 'center', gap: s('space1') }}>
        <SymbolMark size={26} />
        <Wordmark height={13} />
      </View>
      <View style={{ gap: 2 }}>
        {rows.map(([k, v]) => (
          <View
            key={k}
            style={{ flexDirection: 'row', alignItems: 'baseline' }}
          >
            <Text variant="caption" color="inkSecondary" style={{ width: 72 }}>
              {k}
            </Text>
            <Text variant="nameSmall">{v}</Text>
          </View>
        ))}
      </View>
      {ruled(false)}
    </View>
  )
}

/**
 * 日々 with no records yet: the page waits like a new album, with photo corners where today's
 * prints will go and the date stamp not pressed yet.
 */
export function DaysEmpty() {
  const s = useSpace()
  const { colors } = useTheme()
  const width = useContentWidth()
  const gap = s('space2')
  const size = Math.floor((width - gap * 2) / 3)
  return (
    <View style={{ gap: s('space4'), paddingTop: s('space6') }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant="title" style={{ flex: 1 }}>
          今日
        </Text>
        <View style={{ opacity: 0.9 }}>
          <DateStamp
            size={stampSize.stampCard}
            date=""
            color={colors.rule}
            tilt={0}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap }}>
        {[0, 1, 2].map((i) => (
          <PhotoCorners key={i} size={size} />
        ))}
      </View>
      <Text variant="body" color="inkSecondary">
        今日、口にしたものが、ここに並んでいきます。下の金の丸を押して、最初の一品を残してみてください。
      </Text>
    </View>
  )
}
