import {
  type IconName,
  printGap,
  quietMotion,
  stampSize,
  textStyles,
  unitGap,
} from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  type CardPutAway,
  CardReceipt,
  CardRow,
  CardShell,
  CardWords,
} from '../components/Card'
import {
  GlassIconButton,
  GlassSegments,
  TextLink,
} from '../components/Controls'
import { FeelingRow } from '../components/FeelingStamp'
import { Glass } from '../components/Glass'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { SymbolMark, Wordmark } from '../components/Logo'
import { FadeIn, PressableScale } from '../components/Motion'
import { useSideBand } from '../components/PhoneFrame'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../components/Ribbon'
import { Sample } from '../components/Sample'
import { mealRowColumns, Screen, useContentWidth } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import { AlbumNotice } from './days/AlbumEntrance'
import type { DaysVM, DayVM, MealRowVM, TopCardVM } from './types'

/** The three ways to look at 日々. */
export type DaysView = 'day' | 'calendar' | 'map'

/** The three views of 日々, with their marks. */
const daysViews: readonly { key: DaysView; icon: IconName; label: string }[] = [
  { key: 'day', icon: 'viewDays', label: '日' },
  { key: 'calendar', icon: 'calendar', label: '暦' },
  { key: 'map', icon: 'map', label: '地図' },
]

/** What the header row of 日々 holds (日, 暦 and 地図 share it). */
export interface DaysToolbarProps {
  readonly view: DaysView
  readonly onView?: (v: DaysView) => void
  readonly onSettings?: () => void
  /** Draw the menu of the views open (the gallery shows it on the iPhone Duo). */
  readonly viewMenuOpen?: boolean
}

/**
 * The left of 日々's header row: the wordmark. It stays on the page when the buttons go to the
 * side band (iPhone Duo).
 * @returns The wordmark.
 */
export function DaysWordmark() {
  return <Wordmark height={19} />
}

/**
 * The buttons of 日々's header row: the view switch and settings. They are the navigation bar's
 * buttons, so on the iPhone Duo the OS stacks them in the side band (direction.md "OS との分担").
 * @param props - The view and its handlers.
 * @returns The buttons, in order.
 */
export function daysToolbar(props: DaysToolbarProps): ReactNode[] {
  return [
    <DaysViewSwitch key="view" {...props} />,
    <GlassIconButton
      key="settings"
      icon="settings"
      label="設定"
      onPress={props.onSettings}
    />,
  ]
}

/**
 * 日 · 暦 · 地図: three segments in the header row. In the side band (iPhone Duo), where a
 * button is one round mark, it is one button showing the view now, which opens a menu of the
 * three, as a toolbar's menu does on iOS.
 */
function DaysViewSwitch({ view, onView, viewMenuOpen }: DaysToolbarProps) {
  const band = useSideBand()
  const [open, setOpen] = useState(viewMenuOpen ?? false)
  if (!band) {
    return <GlassSegments items={daysViews} value={view} onChange={onView} />
  }
  const now = daysViews.find((v) => v.key === view) ?? daysViews[0]
  return (
    <View>
      <GlassIconButton
        icon={now?.icon ?? 'viewDays'}
        label={`見方、${now?.label ?? '日'}`}
        onPress={() => setOpen((o) => !o)}
      />
      {open ? (
        <ViewMenu
          view={view}
          onView={(v) => {
            setOpen(false)
            onView?.(v)
          }}
        />
      ) : null}
    </View>
  )
}

/** Width of the menu of the views. */
const viewMenuWidth = 168

/**
 * The menu of the views, opened from the button in the side band: a glass panel beside the
 * button, over the page, with the view now checked (the OS draws it on iOS).
 * @returns Menu.
 */
function ViewMenu({
  view,
  onView,
}: {
  readonly view: DaysView
  readonly onView: (v: DaysView) => void
}) {
  return (
    <Glass
      accessibilityRole="menu"
      style={{
        position: 'absolute',
        top: 0,
        right: 44 + 10,
        width: viewMenuWidth,
        borderRadius: 22,
        paddingVertical: 6,
        zIndex: 30,
      }}
    >
      {daysViews.map((v) => {
        const on = v.key === view
        return (
          <Pressable
            key={v.key}
            onPress={() => onView(v.key)}
            accessibilityRole="menuitem"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              minHeight: 44,
              paddingHorizontal: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View style={{ width: 18, alignItems: 'center' }}>
              {on ? <Icon name="check" size={15} color="ink" /> : null}
            </View>
            <Text variant="body" style={{ flex: 1 }}>
              {v.label}
            </Text>
            <Icon name={v.icon} size={19} color="inkSecondary" />
          </Pressable>
        )
      })}
    </Glass>
  )
}

/** Handlers of the top card. */
export interface TopCardHandlers {
  readonly onFeeling?: (itemId: string, f: Feeling) => void
  readonly onOpen?: (card: TopCardVM) => void
  /** Put away for now: あとで答える, 今日は閉じる, ×. The next card comes. */
  readonly onClose?: (card: TopCardVM) => void
  /** Put away for good: 好みに入れない, もう出さない. The card folds into one line. */
  readonly onNever?: (card: TopCardVM) => void
  /** 取り消す on that line: the card comes back as it was. */
  readonly onUndoNever?: (card: TopCardVM) => void
}

/**
 * The single card at the top of 日々 (好みの1問, お知らせ, アルバム ...). Every card is put away
 * from its top right (direction.md "カードの操作の決まり"): 「…」 with a menu when there are two
 * ways (for now, and for good), × when there is one.
 */
export function TopCard({
  card,
  menuOpen,
  onFeeling,
  onOpen,
  onClose,
  onNever,
  onUndoNever,
}: {
  readonly card: TopCardVM
  /** Draw the menu of 「…」 open (the gallery). */
  readonly menuOpen?: boolean
} & TopCardHandlers) {
  const [picked, setPicked] = useState<Feeling>()
  const close = (a11yLabel: string): CardPutAway => ({
    type: 'close',
    a11yLabel,
    onPress: () => onClose?.(card),
  })
  if (card.type === 'feeling') {
    if (card.putAway) {
      return (
        <CardReceipt
          text={`${card.name}は、好みに入れません。`}
          onUndo={() => onUndoNever?.(card)}
        />
      )
    }
    return (
      <CardShell
        head={card.note}
        menuOpen={menuOpen}
        putAway={{
          type: 'menu',
          title: card.name,
          now: { label: 'あとで答える', onPress: () => onClose?.(card) },
          never: {
            label: '好みに入れない',
            // Says what happens, so it is not read as 合わなかった.
            note: 'この品には答えず、好みのタブにも入れません。\n設定から戻せます。',
            onPress: () => onNever?.(card),
          },
        }}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <CardWords title={card.question} note={card.aside} />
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
        putAway={close('お知らせを閉じる')}
        onOpen={() => onOpen?.(card)}
      >
        <CardWords title={card.title} note={card.body} />
      </CardShell>
    )
  }
  if (card.type === 'best') {
    return (
      <CardShell
        head={`${card.kindName}のページ`}
        putAway={close('ランキングの知らせを閉じる')}
        onOpen={() => onOpen?.(card)}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <CardWords
            title="ランキングが替わりました"
            note={`${card.itemName} · ${card.place}`}
          />
        </CardRow>
      </CardShell>
    )
  }
  if (card.type === 'album') {
    return (
      // The same entrance as on 暦: the album's name in the running head, the small closed album
      // and what it binds.
      <CardShell
        head={card.album.title}
        putAway={close('アルバムの知らせを閉じる')}
        onOpen={() => onOpen?.(card)}
        a11yLabel={`${card.album.title}、${card.album.note}`}
        a11yHint="アルバムを開きます"
      >
        <AlbumNotice album={card.album} />
      </CardShell>
    )
  }
  if (card.type === 'yearly') {
    if (card.putAway) {
      return (
        <CardReceipt
          text={`${card.name}は、毎年の楽しみに出しません。`}
          onUndo={() => onUndoNever?.(card)}
        />
      )
    }
    return (
      <CardShell
        head="毎年の楽しみ"
        menuOpen={menuOpen}
        putAway={{
          type: 'menu',
          title: card.name,
          now: { label: '今日は閉じる', onPress: () => onClose?.(card) },
          never: {
            label: 'もう出さない',
            note: 'この品は、毎年の楽しみに出しません。',
            onPress: () => onNever?.(card),
          },
        }}
        onOpen={() => onOpen?.(card)}
      >
        <CardRow lead={<ItemThumb t={card.thumb} size={60} />}>
          <CardWords title={card.title} note={card.note} />
        </CardRow>
      </CardShell>
    )
  }
  if (card.type === 'lateAchievements') {
    return (
      <CardShell
        head="しるし"
        putAway={close('しるしの知らせを閉じる')}
        onOpen={() => onOpen?.(card)}
      >
        {/* One lead per card: the stamp pressed last (as on 好み); the title says how many. */}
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
      </CardShell>
    )
  }
  return (
    <CardShell head="はじめに" putAway={close('ヒントを閉じる')}>
      <CardWords
        title="撮るだけで残ります"
        note="下の金の丸を押すと、カメラが開きます。長く押すと、写真なしで残せます。"
      />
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
  const gap = s(printGap)
  const columns = mealRowColumns(width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  const stacked = scale >= 1.3
  const label = `${meal.title}、${meal.time}、${meal.thumbs.length + meal.more}品`
  const selected = useSpreadSelected(meal.id)
  return (
    <View style={{ gap: s('space2') }}>
      <PressableScale
        onPress={() => onOpen?.(meal.id)}
        accessibilityRole="button"
        accessibilityLabel={label}
        {...selectedA11y(selected)}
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
      <SelectionRibbon selected={selected} />
    </View>
  )
}

/** A day's heading: 今日 with its date, or a past date with its weekday. */
function DayHeading({
  heading,
  note,
  a11yLabel,
}: {
  readonly heading: string
  readonly note?: string
  readonly a11yLabel: string
}) {
  const s = useSpace()
  const scale = useTextScale()
  const stacked = scale >= 1.3
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={a11yLabel}
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'baseline',
        gap: stacked ? 0 : s('space2'),
      }}
    >
      <Text variant="title">{heading}</Text>
      {note ? (
        <Text variant="footnote" color="inkSecondary">
          {note}
        </Text>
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
  return (
    <View style={{ gap: s('space3') }}>
      <DayHeading
        heading={day.heading}
        note={day.note}
        a11yLabel={day.a11yLabel}
      />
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
        // Above the days under it, so the card's menu opens over them.
        { opacity: v, transform: [{ translateY }], zIndex: 1 },
        folding ? { height, overflow: 'hidden' } : null,
      ]}
    >
      {/* The same card may change (put away for good, then back): draw its latest state. */}
      {render(card?.id === shown.id ? card : shown)}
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
  /** Draw the menu of the views open (the gallery, on the iPhone Duo). */
  readonly viewMenuOpen?: boolean
  /** Draw the top card's menu open (the gallery). */
  readonly cardMenuOpen?: boolean
}

/** 日々, the 日 view: today back to the past in one line, with one card on top. */
export function DaysScreen(props: DaysScreenProps) {
  const s = useSpace()
  const { vm } = props
  return (
    <Screen
      header={<DaysWordmark />}
      toolbar={daysToolbar({
        view: props.view ?? 'day',
        onView: props.onView,
        onSettings: props.onSettings,
        viewMenuOpen: props.viewMenuOpen,
      })}
    >
      <View style={{ height: s('space4') }} />
      <CardSlot
        card={vm.card}
        render={(card) => (
          <View style={{ paddingBottom: s('space8') }}>
            <TopCard
              key={card.id}
              card={card}
              menuOpen={props.cardMenuOpen}
              onFeeling={props.onFeeling}
              onOpen={props.onOpen}
              onClose={props.onClose}
              onNever={props.onNever}
              onUndoNever={props.onUndoNever}
            />
          </View>
        )}
      />
      {vm.empty ? <DaysEmpty empty={vm.empty} /> : null}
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
      {vm.since && vm.days.length > 0 ? <Colophon since={vm.since} /> : null}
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
 * rules (子持ち罫): the symbol, the title and the day it began, centered (no 記した人: the album
 * is the owner's own, and the owner needs no byline; no 綴じ手 or 奥付: words most people do not
 * know). With only a few records, it still closes the page as the first page of a book.
 */
export function Colophon({ since }: { readonly since: string }) {
  const { colors } = useTheme()
  const s = useSpace()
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
      accessibilityLabel={`ひなみ。はじまり、${since}`}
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'baseline',
          columnGap: s('space2'),
        }}
      >
        <Text variant="caption" color="inkSecondary">
          はじまり
        </Text>
        <Text variant="nameSmall">{since}</Text>
      </View>
      {ruled(false)}
    </View>
  )
}

/**
 * 日々 before the first record: today's heading and one quiet sentence, then the page as it
 * will be (a sample day) drawn faint and melting into the paper, with no label. The first record
 * takes its place.
 */
export function DaysEmpty({
  empty,
}: {
  readonly empty: NonNullable<DaysVM['empty']>
}) {
  const s = useSpace()
  return (
    <View style={{ gap: s('space3') }}>
      <DayHeading
        heading="今日"
        note={empty.todayNote}
        a11yLabel={`今日、${empty.todayNote}`}
      />
      <Text variant="body" color="inkSecondary">
        口にしたものが、ここに並んでいきます。
      </Text>
      {empty.sample ? (
        <View style={{ marginTop: s('space3') }}>
          <Sample label={empty.sampleLabel}>
            <View style={{ gap: s('space6') }}>
              {empty.sample.map((m) => (
                <MealRow key={m.id} meal={m} />
              ))}
            </View>
          </Sample>
        </View>
      ) : null}
    </View>
  )
}
