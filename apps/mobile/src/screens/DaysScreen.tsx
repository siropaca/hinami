import { quietMotion, radius, stampSize } from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import {
  GlassIconButton,
  GlassSegments,
  TextLink,
} from '../components/Controls'
import { FeelingRow } from '../components/FeelingStamp'
import { ItemThumb } from '../components/ItemThumb'
import { SymbolMark, Wordmark } from '../components/Logo'
import { FadeIn, PressableScale } from '../components/Motion'
import { Screen, useContentWidth } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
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

/** The single card at the top of 日々 (気持ちの 1 問, お知らせ, アルバム ...). */
export function TopCard({
  card,
  onFeeling,
  onOpen,
  onClose,
}: { readonly card: TopCardVM } & TopCardHandlers) {
  const { colors } = useTheme()
  const s = useSpace()
  const [picked, setPicked] = useState<Feeling>()
  const box = {
    backgroundColor: colors.surface,
    borderRadius: radius.radiusSlip,
    padding: s('space4'),
    gap: s('space3'),
  }
  if (card.type === 'feeling') {
    return (
      <View style={box}>
        <View
          style={{
            flexDirection: 'row',
            gap: s('space3'),
            alignItems: 'center',
          }}
        >
          <ItemThumb t={card.thumb} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading">{card.question}</Text>
            <Text variant="caption" color="inkSecondary">
              {card.note}
            </Text>
          </View>
        </View>
        <FeelingRow
          value={picked}
          onChange={(f) => {
            if (picked) return
            setPicked(f)
            // Let the ink settle in the stamp before the card leaves.
            setTimeout(() => onFeeling?.(card.itemId, f), 650)
          }}
        />
      </View>
    )
  }
  if (card.type === 'notice') {
    return (
      <View style={box}>
        <Text variant="caption" color="inkSecondary">
          HINAMI からのお知らせ
        </Text>
        <Text variant="heading">{card.title}</Text>
        <Text variant="footnote" color="inkSecondary">
          {card.body}
        </Text>
        <View style={{ flexDirection: 'row', gap: s('space5') }}>
          <TextLink onPress={() => onOpen?.(card)}>読む</TextLink>
          <TextLink onPress={() => onClose?.(card)}>閉じる</TextLink>
        </View>
      </View>
    )
  }
  if (card.type === 'best') {
    return (
      <Pressable
        onPress={() => onOpen?.(card)}
        accessibilityRole="button"
        style={box}
      >
        <Text variant="caption" color="inkSecondary">
          {`${card.kindName}の頁`}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: s('space3'),
            alignItems: 'center',
          }}
        >
          <ItemThumb t={card.thumb} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading">いちばんが替わりました</Text>
            <Text variant="footnote" color="inkSecondary">
              {`${card.itemName} · ${card.place}`}
            </Text>
          </View>
        </View>
      </Pressable>
    )
  }
  if (card.type === 'album') {
    return (
      // The same closed album that stands in the calendar at the turn of the season.
      <AlbumEntrance
        album={{
          id: card.id,
          title: card.title,
          note: card.note,
          thumbs: card.photos.map((p) => ({ itemId: p.id, photo: p })),
        }}
        onOpen={() => onOpen?.(card)}
      />
    )
  }
  if (card.type === 'yearly') {
    return (
      <Pressable
        onPress={() => onOpen?.(card)}
        accessibilityRole="button"
        style={box}
      >
        <View
          style={{
            flexDirection: 'row',
            gap: s('space3'),
            alignItems: 'center',
          }}
        >
          <ItemThumb t={card.thumb} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="caption" color="inkSecondary">
              毎年の楽しみ
            </Text>
            <Text variant="heading">{card.title}</Text>
            <Text variant="footnote" color="inkSecondary">
              {card.note}
            </Text>
          </View>
        </View>
        <TextLink variant="caption" onPress={() => onClose?.(card)}>
          この楽しみは出さない
        </TextLink>
      </Pressable>
    )
  }
  if (card.type === 'lateAchievements') {
    return (
      <Pressable
        onPress={() => onOpen?.(card)}
        accessibilityRole="button"
        style={box}
      >
        <View
          style={{
            flexDirection: 'row',
            gap: s('space3'),
            alignItems: 'center',
          }}
        >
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
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading">{`実績が ${card.count} つ解除されました`}</Text>
            <Text variant="footnote" color="inkSecondary">
              これまでの記録を見直して、さかのぼって解除しました
            </Text>
          </View>
        </View>
      </Pressable>
    )
  }
  return (
    <View style={box}>
      <Text variant="heading">撮るだけで残ります</Text>
      <Text variant="footnote" color="inkSecondary">
        下の金の丸を押すと、カメラが開きます。長く押すと、写真なしで残せます。
      </Text>
      <TextLink onPress={() => onClose?.(card)}>わかりました</TextLink>
    </View>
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
  const gap = s('space1') + 2
  const size = Math.floor((width - gap * 2) / 3)
  const stacked = scale >= 1.3
  const label = `${meal.title}、${meal.time}、${meal.thumbs.length + meal.more} 品`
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
        >{`ほか ${meal.more} 品`}</Text>
      ) : null}
      {meal.placeType === 'area' ? (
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
        {vm.days.map((d, i) => (
          <FadeIn key={d.id} index={i}>
            <DaySection
              day={d}
              onOpenMeal={props.onOpenMeal}
              onChooseShop={props.onChooseShop}
            />
          </FadeIn>
        ))}
      </View>
      {vm.since && vm.days.length > 0 ? <Colophon since={vm.since} /> : null}
    </Screen>
  )
}

/**
 * The colophon (奥付) at the very end of 日々: the album closes with the mark and the day it
 * began. With only a few records, it still makes the page read as the first page of a book.
 */
export function Colophon({ since }: { readonly since: string }) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityLabel={`日次のはじまり、${since}`}
      style={{
        alignItems: 'center',
        gap: s('space2'),
        marginTop: s('space10') + s('space4'),
      }}
    >
      <View style={{ width: 32, height: 1, backgroundColor: colors.rule }} />
      <View style={{ height: s('space2') }} />
      <SymbolMark size={30} />
      <Text variant="nameSmall" color="inkSecondary">
        日次のはじまり
      </Text>
      <Text variant="caption" color="inkSecondary">
        {since}
      </Text>
    </View>
  )
}

/** 日々 with no records yet. */
export function DaysEmpty() {
  const s = useSpace()
  const { colors } = useTheme()
  const width = useContentWidth()
  const size = Math.floor((width - 12) / 3)
  return (
    <View style={{ gap: s('space4'), paddingTop: s('space8') }}>
      <Text variant="title">今日</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: radius.radiusPhoto,
              borderWidth: 1,
              borderColor: colors.rule,
              borderStyle: 'dashed',
            }}
          />
        ))}
      </View>
      <Text variant="body" color="inkSecondary">
        ここに、今日口にしたものが並びます。下の金の丸を押して、最初の一品を残してみてください。
      </Text>
    </View>
  )
}
