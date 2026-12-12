import { printGap } from '@hinami/design'
import type { Feeling } from '@hinami/domain'
import { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Pressable,
  type ScrollViewInstance,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TextLink } from '../components/Controls'
import { FeelingRow, FeelingStamp } from '../components/FeelingStamp'
import { Icon } from '../components/Icon'
import { FadeIn } from '../components/Motion'
import { NavBar, useNavBarSpace, useTitleUnderRow } from '../components/NavBar'
import { OriginalPhoto, Thumb } from '../components/Photo'
import { PreviousLine } from '../components/PreviousLine'
import {
  Rule,
  Screen,
  useContentWidth,
  useScreenWidth,
} from '../components/Screen'
import { Slip } from '../components/Slip'
import { Text } from '../components/Text'
import { useSpace, useTheme } from '../theme/theme'
import type { MealVM } from './types'

/**
 * An item's feeling on 食事の詳細: the pressed stamp, which opens the four again to change it,
 * or, when not given yet, one quiet line that opens them, so a meal of many items is not a wall
 * of frames. Choosing one closes the row.
 */
export function FeelingPick({
  value,
  onChange,
}: {
  readonly value?: Feeling
  readonly onChange?: (f: Feeling) => void
}) {
  const s = useSpace()
  const [open, setOpen] = useState(false)
  if (!open) {
    return value ? (
      <View style={{ flexDirection: 'row' }}>
        <FeelingStamp feeling={value} pressed onPress={() => setOpen(true)} />
      </View>
    ) : (
      // An action stands at the right, where the thumb reaches it (2026-12-08, the maker).
      <TextLink
        variant="footnote"
        onPress={() => setOpen(true)}
        style={{ alignSelf: 'flex-end' }}
      >
        好みを付ける
      </TextLink>
    )
  }
  return (
    <FadeIn style={{ gap: s('space2') }}>
      <Text variant="footnote" color="inkSecondary">
        いかがでしたか？
      </Text>
      <FeelingRow
        value={value}
        onChange={(f) => {
          onChange?.(f)
          setOpen(false)
        }}
      />
    </FadeIn>
  )
}

/**
 * A short gold line in the margin beside the item a record was opened at (from a kind's page,
 * a ranking, 前にも or search). Gold is the color of what was chosen; it fades after a moment
 * so the page returns to plain paper.
 */
function FocusMark() {
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const v = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 0,
      delay: 1800,
      duration: reduceMotion ? 0 : 700,
      useNativeDriver: true,
    }).start()
  }, [v, reduceMotion])
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -11,
        top: s(6),
        width: 2,
        height: s('space5'),
        borderRadius: 1,
        backgroundColor: colors.gold,
        opacity: v,
      }}
    />
  )
}

/** Props of MealScreen. */
export interface MealScreenProps {
  readonly vm: MealVM
  /** Opened at this item (from outside the meal): scrolled to it, with a gold mark. */
  readonly focusItemId?: string
  /**
   * Opened at the meal's own photos (a menu pressed in a meal's row on 日々): scrolled to them,
   * with the same gold mark.
   */
  readonly focusMealPhotoId?: string
  readonly onBack?: () => void
  readonly onMore?: () => void
  /** The 「…」 of one item (編集する, まとめる, 好みに入れない, 消す). */
  readonly onItemMore?: (itemId: string) => void
  readonly onFeeling?: (itemId: string, f: Feeling) => void
  /** 前にも: opens これまでの記録 at the newest earlier record of the same item. */
  readonly onPrevious?: (itemId: string) => void
  readonly onChooseShop?: () => void
  /** Shows a photo large (an item's, or a meal photo). */
  readonly onPhoto?: (photoId: string) => void
}

/**
 * 食事の詳細: the one page where a record is looked back on. When and where, then each item in
 * the ratio it was taken, uncut: its name, its feeling, and 前にも when it was kept before.
 * Pressing a photo shows it large; what is done to an item (編集する and the rest) is under the
 * 「…」 beside its name, as the meal's own is at the top. There is no separate page per item:
 * an item opened from elsewhere opens here, at its place.
 */
export function MealScreen({
  vm,
  focusItemId,
  focusMealPhotoId,
  onBack,
  onMore,
  onItemMore,
  onFeeling,
  onPrevious,
  onChooseShop,
  onPhoto,
}: MealScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const screen = useScreenWidth()
  const insets = useSafeAreaInsets()
  const navBarHeight = useNavBarSpace()
  const scroll = useRef<ScrollViewInstance>(null)
  const listY = useRef<number | undefined>(undefined)
  const itemY = useRef<number | undefined>(undefined)
  const photosY = useRef<number | undefined>(undefined)
  const done = useRef(false)
  const photosFocused =
    focusMealPhotoId !== undefined &&
    vm.mealPhotos.some((p) => p.id === focusMealPhotoId)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new focus means a new jump
  useEffect(() => {
    done.current = false
    jump()
  }, [focusItemId, focusMealPhotoId])
  /**
   * Where the focused spot starts on the page, once it is known.
   * @returns The y of the item or of the meal's photos, or undefined.
   */
  function focusY(): number | undefined {
    if (photosFocused) return photosY.current
    // The first item already shows under the meal's heading: only later items need the scroll.
    if (!focusItemId || vm.items[0]?.id === focusItemId) return undefined
    if (listY.current === undefined || itemY.current === undefined)
      return undefined
    return listY.current + itemY.current
  }
  /** Scrolls to the focused item (or the meal's photos) once its position is known. */
  function jump() {
    const y = focusY()
    if (done.current || y === undefined) return
    done.current = true
    scroll.current?.scrollTo({
      // Below the status bar and the navigation bar, which lie over the page.
      y: Math.max(0, y - insets.top - navBarHeight - s('space4')),
      animated: false,
    })
  }
  // The page's title: the row says it again only once it has scrolled away.
  const pageTitle = useTitleUnderRow()
  return (
    <View style={{ flex: 1 }}>
      <NavBar
        onBack={onBack}
        onMore={onMore}
        scrolledTitle={{ text: vm.title, shown: pageTitle.under }}
      />
      <Screen ref={scroll} bar onScroll={pageTitle.onScroll}>
        <Text variant="footnote" color="inkSecondary">
          {vm.when}
        </Text>
        <Text
          variant="title"
          accessibilityRole="header"
          onLayout={pageTitle.onTitleLayout}
          style={{ marginTop: s('space1') }}
        >
          {vm.title}
        </Text>
        {vm.area ? (
          <Text variant="footnote" color="inkSecondary">
            {vm.area}
          </Text>
        ) : null}
        {vm.placeType === 'area' ? (
          <TextLink
            onPress={onChooseShop}
            style={{ marginTop: s('space2'), alignSelf: 'flex-end' }}
          >
            場所を変更
          </TextLink>
        ) : null}
        {vm.memo ? (
          <Text variant="subhead" style={{ marginTop: s('space3') }}>
            {vm.memo}
          </Text>
        ) : null}

        <View
          style={{ marginTop: s('space6'), gap: s('space8') }}
          onLayout={(e) => {
            listY.current = e.nativeEvent.layout.y
            jump()
          }}
        >
          {vm.items.map((it) => {
            const name = it.name ?? it.kindName ?? ''
            return (
              <View
                key={it.id}
                style={{ gap: s('space3') }}
                onLayout={
                  it.id === focusItemId
                    ? (e) => {
                        itemY.current = e.nativeEvent.layout.y
                        jump()
                      }
                    : undefined
                }
              >
                {it.id === focusItemId ? <FocusMark /> : null}
                {it.photo ? (
                  <Pressable
                    onPress={() => it.photo && onPhoto?.(it.photo.id)}
                    accessibilityRole="imagebutton"
                    accessibilityLabel={`${name}の写真`}
                    accessibilityHint="写真を大きく表示します"
                  >
                    <OriginalPhoto
                      photo={it.photo}
                      width={width}
                      maxHeight={screen * 1.25}
                    />
                  </Pressable>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Slip
                      name={name}
                      size={width}
                      kind={it.kindName}
                      group={it.kindGroup}
                    />
                  </View>
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: s('space3'),
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="heading">{name}</Text>
                    {it.name && it.kindName ? (
                      <Text variant="caption" color="inkSecondary">
                        {it.kindName}
                      </Text>
                    ) : null}
                  </View>
                  <ItemMore
                    label={`${name}の操作`}
                    onPress={() => onItemMore?.(it.id)}
                  />
                </View>
                <FeelingPick
                  value={it.feeling}
                  onChange={(f) => onFeeling?.(it.id, f)}
                />
                {/* The memo is the person's own words about this time, so it comes first;
                    前にも looks back from it to the times before. */}
                {it.memo ? <Text variant="subhead">{it.memo}</Text> : null}
                {it.previous ? (
                  <PreviousLine
                    text={it.previous.text}
                    onPress={() =>
                      it.previous && onPrevious?.(it.previous.itemId)
                    }
                  />
                ) : null}
              </View>
            )
          })}
        </View>

        {vm.mealPhotos.length > 0 ? (
          <View
            style={{ marginTop: s('space6') }}
            onLayout={(e) => {
              photosY.current = e.nativeEvent.layout.y + s('space6')
              jump()
            }}
          >
            <Rule style={{ marginBottom: s('space6') }} />
            <View style={{ gap: s('space3') }}>
              {photosFocused ? <FocusMark /> : null}
              <Text variant="footnote" color="inkSecondary">
                食事の写真 · お品書き、店の外観など
              </Text>
              <View style={{ flexDirection: 'row', gap: s(printGap) }}>
                {vm.mealPhotos.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => onPhoto?.(p.id)}
                    accessibilityRole="imagebutton"
                    accessibilityLabel="食事の写真"
                    accessibilityHint="写真を大きく表示します"
                  >
                    <Thumb photo={p} size={76} />
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        ) : null}
      </Screen>
    </View>
  )
}

/**
 * The 「…」 beside an item's name: a quiet mark in the ink of the notes, its hit area reaching
 * 44pt.
 */
function ItemMore({
  label,
  onPress,
}: {
  readonly label: string
  readonly onPress?: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={12}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Icon name="more" size={20} color="inkSecondary" />
    </Pressable>
  )
}
