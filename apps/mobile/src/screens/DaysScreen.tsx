import { radius, stampSize } from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { Pressable, View } from 'react-native'
import {
  GlassIconButton,
  GlassSegments,
  TextLink,
} from '../components/Controls'
import { FeelingRow } from '../components/FeelingStamp'
import { ItemThumb } from '../components/ItemThumb'
import { Wordmark } from '../components/Logo'
import { Thumb } from '../components/Photo'
import { Screen, useContentWidth } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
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
        <FeelingRow onChange={(f) => onFeeling?.(card.itemId, f)} />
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
      <Pressable
        onPress={() => onOpen?.(card)}
        accessibilityRole="button"
        style={box}
      >
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {card.photos.slice(0, 4).map((p) => (
            <Thumb key={p.id} photo={p} size={62} />
          ))}
        </View>
        <Text variant="heading">{card.title}</Text>
        <Text variant="footnote" color="inkSecondary">
          {card.note}
        </Text>
      </Pressable>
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
      <Pressable
        onPress={() => onOpen?.(meal.id)}
        accessibilityRole="button"
        accessibilityLabel={label}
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
          <Text variant="caption" color="inkSecondary">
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
      </Pressable>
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
      {vm.card ? (
        <View style={{ marginBottom: s('space8') }}>
          <TopCard
            card={vm.card}
            onFeeling={props.onFeeling}
            onOpen={props.onOpen}
            onClose={props.onClose}
          />
        </View>
      ) : null}
      {vm.days.length === 0 ? <DaysEmpty /> : null}
      <View style={{ gap: s('space10') }}>
        {vm.days.map((d) => (
          <DaySection
            key={d.id}
            day={d}
            onOpenMeal={props.onOpenMeal}
            onChooseShop={props.onChooseShop}
          />
        ))}
      </View>
    </Screen>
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
