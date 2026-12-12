import { radius } from '@hinami/design'
import { type ReactNode, useState } from 'react'
import { Pressable, type TextStyle, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  GlassIconButton,
  SectionHeading,
  TextLink,
} from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { TabWordmark } from '../../components/Logo'
import { MealPrints } from '../../components/MealPrints'
import { FadeIn, PressableScale } from '../../components/Motion'
import { useSideBand } from '../../components/PhoneFrame'
import { Thumb } from '../../components/Photo'
import { PhotoCorners } from '../../components/PhotoCorners'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../../components/Ribbon'
import {
  gridColumns,
  HeadingGroup,
  Screen,
  useContentWidth,
} from '../../components/Screen'
import { FieldHint } from '../../components/SheetParts'
import { Slip } from '../../components/Slip'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { MealFocus } from '../types'
import { qty } from './format'
import {
  type BackTab,
  fieldBottomSpace,
  SearchBar,
  SearchField,
  type SearchFieldMode,
  toolbarFieldWidth,
  useSearchFieldPlace,
} from './SearchField'
import type {
  HitTextVM,
  KindChipVM,
  KindHitVM,
  MealHitVM,
  MonthHitVM,
  NameHitVM,
  SearchNoneVM,
  SearchPageVM,
  SearchResultsVM,
  SearchStartVM,
} from './types'

/** Names shown before 「ほかN品を見る」. */
const namesShown = 5

/** A link in a wrapping row may take the whole line and wrap its words at large text. */
const linkInRow = { maxWidth: '100%' } as const

/** The browser's underline fine-tuning (iOS draws its own underline below the baseline). */
const webUnderline = {
  textUnderlineOffset: 4,
  textDecorationThickness: 1,
} as unknown as TextStyle

/**
 * A text with the matched part underlined in gold, like a line drawn under a word in an index.
 * The weight stays the same, so the name keeps its own face, and no marker covers the words.
 */
export function HitText({
  value,
  variant,
  color = 'ink',
  numberOfLines,
}: {
  readonly value: HitTextVM
  readonly variant: 'title' | 'name' | 'heading' | 'caption' | 'footnote'
  readonly color?: 'ink' | 'inkSecondary'
  readonly numberOfLines?: number
}) {
  const { colors, platform } = useTheme()
  const { text, hit } = value
  if (!hit) {
    return (
      <Text variant={variant} color={color} numberOfLines={numberOfLines}>
        {text}
      </Text>
    )
  }
  return (
    <Text variant={variant} color={color} numberOfLines={numberOfLines}>
      {text.slice(0, hit.start)}
      <Text
        variant={variant}
        color="ink"
        style={[
          {
            textDecorationLine: 'underline',
            textDecorationStyle: 'solid',
            textDecorationColor: colors.gold,
          },
          platform === 'web' ? webUnderline : null,
        ]}
      >
        {text.slice(hit.start, hit.end)}
      </Text>
      {text.slice(hit.end)}
    </Text>
  )
}

/** One word searched lately. */
function RecentRow({
  word,
  onPress,
}: {
  readonly word: string
  readonly onPress?: (w: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={() => onPress?.(word)}
      accessibilityRole="button"
      accessibilityLabel={`${word}、最近探した言葉`}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space2'),
        borderBottomWidth: 1,
        borderBottomColor: colors.rule,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name="previous" size={18} color="inkSecondary" />
      <Text variant="body" numberOfLines={2} style={{ flex: 1 }}>
        {word}
      </Text>
      <Icon name="forward" size={13} color="rule" />
    </Pressable>
  )
}

/** A kind to search by: a small print of its cover and the name in mincho. */
function KindChip({
  chip,
  onPress,
}: {
  readonly chip: KindChipVM
  readonly onPress?: (name: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <PressableScale
      onPress={() => onPress?.(chip.name)}
      accessibilityRole="button"
      accessibilityLabel={`${chip.name}で探す、${qty(chip.count, '品')}`}
      style={{
        minHeight: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.rule,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space2'),
        paddingLeft: 6,
        paddingRight: s('space4'),
        paddingVertical: 4,
      }}
    >
      {chip.cover.photo ? (
        <Thumb photo={chip.cover.photo} size={30} crop={chip.cover.crop} />
      ) : (
        <Slip
          name={chip.cover.name ?? chip.name}
          size={30}
          group={chip.cover.kindGroup}
        />
      )}
      <Text variant="name">{chip.name}</Text>
      <Text variant="caption" color="inkSecondary">
        {String(chip.count)}
      </Text>
    </PressableScale>
  )
}

/** Handlers of the start page. */
interface StartHandlers {
  readonly onRecent?: (w: string) => void
  readonly onClearRecent?: () => void
  readonly onKindChip?: (name: string) => void
}

/**
 * The index before the first record: what will be searchable, drawn as the empty lines of an
 * album's index (places held by photo corners, and hairlines), waiting to be filled.
 */
function IndexPlaceholder() {
  const { colors } = useTheme()
  const s = useSpace()
  const lines = [
    { label: '名前', width: '62%' },
    { label: '店', width: '48%' },
    { label: '種類', width: '36%' },
  ] as const
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ gap: s('space4') }}
    >
      {lines.map((l) => (
        <View
          key={l.label}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: s('space3'),
          }}
        >
          <PhotoCorners size={56} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text variant="caption" color="inkSecondary">
              {l.label}
            </Text>
            <View
              style={{
                width: l.width,
                height: 1,
                backgroundColor: colors.rule,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  )
}

/**
 * Room for the kinds, before any kind has two records: small places held by photo corners, each
 * with a hairline where the name will be written, like the kinds that will line up here.
 */
function KindsPlaceholder() {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ gap: s('space3') }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space4') }}
      >
        {[44, 32, 52].map((w) => (
          <View
            key={w}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: s('space2'),
            }}
          >
            <PhotoCorners size={30} />
            <View
              style={{ width: w, height: 1, backgroundColor: colors.rule }}
            />
          </View>
        ))}
      </View>
      <Text variant="footnote" color="inkSecondary">
        同じ種類を2品記録すると、ここに並びます。押すと、その種類の記録をまとめて探せます。
      </Text>
    </View>
  )
}

/**
 * The kinds to search by as chips, or the room held for them before any kind has two records.
 */
function KindChips({
  kinds,
  onKindChip,
}: {
  readonly kinds: SearchStartVM['kinds']
  readonly onKindChip?: (name: string) => void
}) {
  const s = useSpace()
  if (kinds.length === 0) return <KindsPlaceholder />
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space2') }}>
      {kinds.map((k) => (
        <KindChip key={k.kindId} chip={k} onPress={onKindChip} />
      ))}
    </View>
  )
}

/**
 * Which part of the page before the results to draw (the start page, or the page when nothing
 * matched). On a spread (iPhone Duo, open like a book) it is split: what is read as a list on the
 * left page under the field (recent words, or what the index will hold; what was not found), the
 * rest on the right page (the kinds).
 */
export type SearchPagePart = 'first' | 'rest'

/**
 * 検索 before typing: words searched lately and the kinds recorded most. Before the first record:
 * what the index will hold.
 */
function SearchStart({
  vm,
  part,
  onRecent,
  onClearRecent,
  onKindChip,
}: {
  readonly vm: SearchStartVM
  /** Draw only this part (all of it unless given). */
  readonly part?: SearchPagePart
} & StartHandlers) {
  const s = useSpace()
  // The kinds are on the page in every state, held by photo corners until a kind has two records,
  // so the page (and a spread's right page) keeps one structure before and after the first record.
  const kindsSection = {
    key: 'kinds',
    node: (
      <View>
        <SectionHeading title="よく記録する種類" />
        <KindChips kinds={vm.kinds} onKindChip={onKindChip} />
      </View>
    ),
  }
  const sections: ReadonlyArray<{
    readonly key: string
    readonly node: ReactNode
  }> =
    vm.records === 0
      ? [
          {
            key: 'index',
            node: (
              <View style={{ gap: s('space8') }}>
                <View style={{ gap: s('space3') }}>
                  <HeadingGroup>
                    <Text variant="heading">ここは、記録の索引になります</Text>
                    <Text variant="body" color="inkSecondary">
                      記録した品は、名前、店、地域、メモ、種類で、あとから引けるようになります。最初の一品を記録すると、索引ができはじめます。
                    </Text>
                  </HeadingGroup>
                </View>
                <IndexPlaceholder />
              </View>
            ),
          },
          kindsSection,
        ]
      : [
          ...(vm.recent.length > 0
            ? [
                {
                  key: 'recent',
                  node: (
                    <View>
                      <SectionHeading
                        title="最近探した言葉"
                        action="消す"
                        onAction={onClearRecent}
                      />
                      <View style={{ marginTop: -s('space2') }}>
                        {vm.recent.map((w) => (
                          <RecentRow key={w} word={w} onPress={onRecent} />
                        ))}
                      </View>
                    </View>
                  ),
                },
              ]
            : []),
          kindsSection,
        ]
  // On a spread the left page keeps only what is read as a list (recent words, or what the index
  // will hold), so the kinds stay on the right page whether or not there are recent words.
  const first = (key: string) => key === 'recent' || key === 'index'
  const shown =
    part === 'first'
      ? sections.filter((section) => first(section.key))
      : part === 'rest'
        ? sections.filter((section) => !first(section.key))
        : sections
  return (
    <View style={{ gap: s('space8') }}>
      {shown.map((section, i) => (
        <FadeIn key={section.key} index={i}>
          {section.node}
        </FadeIn>
      ))}
    </View>
  )
}

/**
 * The rest of the page before the results as the right page of a spread, beside the field and
 * the first section on the left page (iPhone Duo, open like a book): the kinds recorded most,
 * before typing and while typing (the right page changes only when a result is opened); the
 * kinds to try when nothing matched.
 */
export function SearchRestPage({
  vm,
  ...handlers
}: { readonly vm: SearchStartVM | SearchNoneVM } & StartHandlers) {
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  return (
    <Screen
      bar
      contentStyle={{
        paddingBottom: fieldBottomSpace('tabBar', insets.bottom, band),
      }}
    >
      {vm.type === 'start' ? (
        <SearchStart vm={vm} part="rest" {...handlers} />
      ) : (
        <SearchNone vm={vm} part="rest" onKindChip={handlers.onKindChip} />
      )}
    </Screen>
  )
}

/** A kind page at the top of the results: its cover (いまのいちばん), the page and the count. */
function KindHitCard({
  hit,
  onPress,
}: {
  readonly hit: KindHitVM
  readonly onPress?: (kindId: string, sub?: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const selected = useSpreadSelected(hit.kindId)
  return (
    <PressableScale
      onPress={() => onPress?.(hit.kindId, hit.sub)}
      accessibilityRole="button"
      accessibilityLabel={`${hit.kindName}のページ${hit.sub ? `、${hit.sub}で開きます` : ''}、${hit.note}`}
      {...selectedA11y(selected)}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
        padding: s('space3'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space4'),
      }}
    >
      <ItemThumb t={hit.cover} size={68} />
      <View style={{ flex: 1, gap: 2 }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: s('space2'),
          }}
        >
          <Text variant="heading">{`${hit.kindName}のページ`}</Text>
          {hit.sub ? (
            <Text variant="footnote" color="inkSecondary">
              {hit.sub}
            </Text>
          ) : null}
        </View>
        <Text variant="footnote" color="inkSecondary">
          {hit.note}
        </Text>
      </View>
      <Icon name="forward" size={16} color="inkSecondary" />
      <SelectionRibbon selected={selected} />
    </PressableScale>
  )
}

/** One name: the print, the name (the hit a step stronger), where and when, and the memo hit. */
function NameRow({
  hit,
  onPress,
}: {
  readonly hit: NameHitVM
  readonly onPress?: (itemId: string) => void
}) {
  const s = useSpace()
  const scale = useTextScale()
  const size = scale >= 1.6 ? 64 : 56
  const selected = useSpreadSelected(hit.itemId)
  return (
    <PressableScale
      onPress={() => onPress?.(hit.itemId)}
      accessibilityRole="button"
      accessibilityLabel={`${hit.name.text}、${hit.note}${hit.memo ? `、メモ ${hit.memo.text}` : ''}`}
      {...selectedA11y(selected)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
      }}
    >
      <ItemThumb t={hit.thumb} size={size} />
      <View style={{ flex: 1, gap: 1 }}>
        <HitText value={hit.name} variant="name" numberOfLines={2} />
        <Text variant="caption" color="inkSecondary">
          {hit.note}
        </Text>
        {hit.memo ? (
          <HitText
            value={{
              text: `メモ: ${hit.memo.text}`,
              hit: hit.memo.hit
                ? { start: hit.memo.hit.start + 4, end: hit.memo.hit.end + 4 }
                : undefined,
            }}
            variant="caption"
            color="inkSecondary"
            numberOfLines={2}
          />
        ) : null}
      </View>
      <SelectionRibbon selected={selected} />
    </PressableScale>
  )
}

/**
 * The only hit, given the room of a page: a larger print, the name as a heading, and the kind
 * as the next search, so one result still reads as an album page rather than a short list.
 */
function NameFeature({
  hit,
  onPress,
  onKindChip,
}: {
  readonly hit: NameHitVM
  readonly onPress?: (itemId: string) => void
  readonly onKindChip?: (name: string) => void
}) {
  const s = useSpace()
  const width = useContentWidth()
  const size = Math.round(width * 0.56)
  const selected = useSpreadSelected(hit.itemId)
  return (
    <View style={{ gap: s('space5') }}>
      <PressableScale
        onPress={() => onPress?.(hit.itemId)}
        accessibilityRole="button"
        accessibilityLabel={`${hit.name.text}、${hit.note}`}
        {...selectedA11y(selected)}
        style={{ gap: s('space3') }}
      >
        <ItemThumb t={hit.thumb} size={size} showKind />
        <View style={{ gap: s('space1') }}>
          <HitText value={hit.name} variant="heading" numberOfLines={3} />
          <Text variant="footnote" color="inkSecondary">
            {hit.note}
          </Text>
          {hit.memo ? (
            <HitText
              value={{
                text: `メモ: ${hit.memo.text}`,
                hit: hit.memo.hit
                  ? { start: hit.memo.hit.start + 4, end: hit.memo.hit.end + 4 }
                  : undefined,
              }}
              variant="footnote"
              color="inkSecondary"
            />
          ) : null}
        </View>
        <SelectionRibbon selected={selected} />
      </PressableScale>
      {hit.kindName ? (
        <Text variant="footnote" color="inkSecondary">
          {'この名前の記録は、いまはこの1品です。'}
          <Text
            variant="footnote"
            color="gold"
            accessibilityRole="link"
            onPress={() => hit.kindName && onKindChip?.(hit.kindName)}
            style={{ fontWeight: '500' }}
          >
            {`${hit.kindName}で探す`}
          </Text>
        </Text>
      ) : null}
    </View>
  )
}

/**
 * One meal under 店と地域: the place, when, what was eaten, then all of its prints in a row that
 * scrolls sideways, as on 日々. The words open 食事の詳細 at its top; a print opens it at that
 * print.
 */
function MealHitRow({
  meal,
  onPress,
}: {
  readonly meal: MealHitVM
  readonly onPress?: (mealId: string, at?: MealFocus) => void
}) {
  const s = useSpace()
  const width = useContentWidth()
  const stacked = useTextScale() >= 1.3
  const selected = useSpreadSelected(meal.mealId)
  return (
    <View style={{ gap: s('space2') }}>
      <PressableScale
        onPress={() => onPress?.(meal.mealId)}
        accessibilityRole="button"
        accessibilityLabel={meal.a11yLabel}
        {...selectedA11y(selected)}
        style={{ gap: 1 }}
      >
        {meal.dateLead && !stacked ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: s('space2'),
            }}
          >
            <Text variant="name">{meal.title.text}</Text>
            <Text variant="caption" color="inkSecondary">
              {meal.note.text}
            </Text>
          </View>
        ) : (
          <>
            <HitText value={meal.title} variant="name" numberOfLines={2} />
            <HitText value={meal.note} variant="caption" color="inkSecondary" />
          </>
        )}
        <Text variant="nameSmall" numberOfLines={2} style={{ marginTop: 2 }}>
          {meal.items}
        </Text>
        {meal.memo ? (
          <HitText
            value={{
              text: `メモ: ${meal.memo.text}`,
              hit: meal.memo.hit
                ? { start: meal.memo.hit.start + 4, end: meal.memo.hit.end + 4 }
                : undefined,
            }}
            variant="caption"
            color="inkSecondary"
          />
        ) : null}
      </PressableScale>
      {/* Four fill the line: the results are many, so their prints are smaller than 日々'. */}
      <MealPrints
        thumbs={meal.thumbs}
        mealPhotos={meal.mealPhotos}
        width={width}
        columns={gridColumns(4, width)}
        onOpen={onPress ? (at) => onPress(meal.mealId, at) : undefined}
      />
      <SelectionRibbon selected={selected} />
    </View>
  )
}

/** A month under 店と地域: the heading with its summary, then the meals. */
function MonthBlock({
  month,
  onMeal,
}: {
  readonly month: MonthHitVM
  readonly onMeal?: (mealId: string, at?: MealFocus) => void
}) {
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  return (
    <View style={{ gap: s('space3') }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${month.heading}、${month.summary}`}
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'baseline',
          columnGap: s('space3'),
        }}
      >
        <HeadingGroup>
          <Text variant="heading">{month.heading}</Text>
          <Text variant="caption" color="inkSecondary">
            {month.summary}
          </Text>
        </HeadingGroup>
      </View>
      <View style={{ gap: s('space5') }}>
        {month.meals.map((m, i) => (
          <FadeIn key={m.mealId} index={i}>
            <MealHitRow meal={m} onPress={onMeal} />
          </FadeIn>
        ))}
      </View>
    </View>
  )
}

/** Handlers of the results. */
interface ResultHandlers {
  readonly onKind?: (kindId: string, sub?: string) => void
  readonly onItem?: (itemId: string) => void
  /** Opens 食事の詳細, at a print when one of a meal's prints was pressed. */
  readonly onMeal?: (mealId: string, at?: MealFocus) => void
}

/**
 * The results, section by section: kind pages → 名前 → 店と地域. Each section settles in as it
 * appears while typing, and rows that stay keep their place.
 */
function SearchResults({
  vm,
  onKind,
  onItem,
  onMeal,
  onKindChip,
}: { readonly vm: SearchResultsVM } & ResultHandlers & {
    readonly onKindChip?: (name: string) => void
  }) {
  const s = useSpace()
  const [open, setOpen] = useState(false)
  const names = open ? vm.names : vm.names.slice(0, namesShown)
  const hidden = vm.names.length - names.length
  const first = vm.names[0]
  const single =
    vm.names.length === 1 && vm.kinds.length === 0 && vm.months.length === 0
  return (
    <View style={{ gap: s('space8') }}>
      {vm.kinds.length > 0 ? (
        <View style={{ gap: s('space3') }}>
          {vm.kinds.map((k, i) => (
            <FadeIn key={`${k.kindId}-${k.sub ?? ''}`} index={i}>
              <KindHitCard hit={k} onPress={onKind} />
            </FadeIn>
          ))}
        </View>
      ) : null}
      {single && first ? (
        <FadeIn key="single" index={1}>
          <SectionHeading title="名前" note="1件" />
          <NameFeature hit={first} onPress={onItem} onKindChip={onKindChip} />
        </FadeIn>
      ) : null}
      {vm.names.length > 0 && !single ? (
        <FadeIn key="names" index={1}>
          <SectionHeading title="名前" note={qty(vm.names.length, '件')} />
          <View style={{ gap: s('space4') }}>
            {names.map((n, i) => (
              <FadeIn key={n.key} index={i}>
                <NameRow hit={n} onPress={onItem} />
              </FadeIn>
            ))}
            {hidden > 0 ? (
              <TextLink
                onPress={() => setOpen(true)}
                style={{ alignSelf: 'flex-end' }}
              >
                {`ほか${qty(hidden, '品')}を見る`}
              </TextLink>
            ) : null}
          </View>
        </FadeIn>
      ) : null}
      {vm.months.length > 0 ? (
        <FadeIn key="meals" index={2}>
          <SectionHeading title="店と地域" note={qty(vm.mealCount, '件')} />
          {vm.place ? (
            <View
              accessible
              accessibilityLabel={`${vm.place.title.text}、${vm.place.note}`}
              style={{ gap: 2, marginBottom: s('space6') }}
            >
              <HitText value={vm.place.title} variant="title" />
              <Text variant="footnote" color="inkSecondary">
                {vm.place.note}
              </Text>
            </View>
          ) : null}
          <View style={{ gap: s('space8') }}>
            {vm.months.map((m) => (
              <MonthBlock key={m.id} month={m} onMeal={onMeal} />
            ))}
          </View>
        </FadeIn>
      ) : null}
    </View>
  )
}

/**
 * Nothing matched: say so, and offer ways to change the words. On a spread the kinds to try are
 * the right page (part rest), what was not found stays under the field.
 */
function SearchNone({
  vm,
  part,
  onClear,
  onKindChip,
}: {
  readonly vm: SearchNoneVM
  /** Draw only this part (all of it unless given). */
  readonly part?: SearchPagePart
  readonly onClear?: () => void
  readonly onKindChip?: (name: string) => void
}) {
  const s = useSpace()
  const query = vm.query
  const kinds = (
    <>
      <SectionHeading title="種類から探す" />
      <KindChips kinds={vm.kinds} onKindChip={onKindChip} />
    </>
  )
  if (part === 'rest') return <FadeIn>{kinds}</FadeIn>
  return (
    <View style={{ gap: s('space10') }}>
      <FadeIn style={{ gap: s('space3'), paddingTop: s('space4') }}>
        <HeadingGroup>
          <Text variant="heading">{`「${query}」に合う記録は、見つかりませんでした`}</Text>
          <Text variant="body" color="inkSecondary">
            言葉を短くするか、種類の名前でも探してみてください。ひらがなとカタカナ、全角と半角の違いは、気にしなくて大丈夫です。
          </Text>
        </HeadingGroup>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            columnGap: s('space6'),
            rowGap: s('space3'),
            marginTop: s('space2'),
          }}
        >
          <TextLink variant="subhead" onPress={onClear} style={linkInRow}>
            言葉を消す
          </TextLink>
        </View>
      </FadeIn>
      {part !== 'first' ? <FadeIn index={1}>{kinds}</FadeIn> : null}
    </View>
  )
}

/** 戻る drawn without a handler (the gallery). */
function noBack(): void {}

/** Props of SearchScreen. */
export interface SearchScreenProps extends StartHandlers, ResultHandlers {
  readonly vm: SearchPageVM
  readonly query: string
  /** Where the stand-in field is drawn; `native` when iOS draws the search field itself. */
  readonly field: SearchFieldMode
  readonly onQuery?: (q: string) => void
  readonly onSubmit?: () => void
  readonly onFocus?: () => void
  /** Close (x) next to the active field. */
  readonly onCancel?: () => void
  /** The folded tab button on the left of the field. */
  readonly onLeave?: () => void
  /** 戻る at the top left of the results: back to the start page, the field emptied. */
  readonly onBack?: () => void
  readonly backTab?: BackTab
  readonly onMap?: () => void
  /** Conversion candidates on the keyboard stand-in. */
  readonly candidates?: readonly string[]
  /** いまの食事の帯 stand-in above the bar (gallery). */
  readonly strip?: ReactNode
  /** Put the cursor in the stand-in field when the screen opens (web). */
  readonly autoFocus?: boolean
  /**
   * Draw only this part of the start page or of the page when nothing matched (a spread's left
   * page draws the first).
   */
  readonly part?: SearchPagePart
}

/**
 * 検索: the iOS 26 search tab. Pressing the tab puts the cursor in the field at once. Before
 * typing it offers recent words and the kinds recorded most; while typing, the results settle in
 * section by section: kind pages, names, then shops and areas by month.
 */
export function SearchScreen(props: SearchScreenProps) {
  const { vm, field } = props
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const band = useSideBand()
  const place = useSearchFieldPlace()
  const hasMap = vm.type === 'results' && vm.mapMealIds.length > 0
  // Turned upright (no band), the field at the top right shares the header row: the map button
  // stands to its left.
  const besideField = place === 'toolbar' && !band
  return (
    <View style={{ flex: 1 }}>
      <Screen
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentStyle={{
          paddingBottom: fieldBottomSpace(field, insets.bottom, band, place),
        }}
        // The wordmark heads the start page as it heads the other tabs, and 検索 starts on the
        // line of their titles. Once something is typed the page is the results, one step in
        // from the start, so 戻る stands there instead (作り手の指摘、2026-12-10): in the same
        // row, so the title does not move.
        header={<TabWordmark />}
        onBack={vm.type === 'start' ? undefined : (props.onBack ?? noBack)}
        toolbar={
          hasMap
            ? [
                <View
                  key="map"
                  style={{
                    marginRight: besideField
                      ? toolbarFieldWidth + s('space2')
                      : 0,
                  }}
                >
                  <GlassIconButton
                    icon="map"
                    label="この記録を地図で見る"
                    onPress={props.onMap}
                  />
                </View>,
              ]
            : []
        }
      >
        <Text variant="titleLarge" accessibilityRole="header">
          検索
        </Text>
        {place === 'title' && field !== 'native' ? (
          // iPhone Duo, closed: the OS puts the field just under the large title.
          <View style={{ flexDirection: 'row', marginTop: s('space3') }}>
            <SearchField
              query={props.query}
              focused={field === 'keyboard'}
              onChangeText={props.onQuery}
              onSubmit={props.onSubmit}
              onFocus={props.onFocus}
              autoFocus={props.autoFocus}
            />
          </View>
        ) : null}
        {vm.type === 'start' && vm.records > 0 ? (
          <FieldHint text="品の名前、店、地域、メモ、種類で探せます。" />
        ) : null}
        <View style={{ height: s('space6') }} />
        {vm.type === 'start' ? (
          <SearchStart
            vm={vm}
            part={props.part}
            onRecent={props.onRecent}
            onClearRecent={props.onClearRecent}
            onKindChip={props.onKindChip}
          />
        ) : null}
        {vm.type === 'results' ? (
          <SearchResults
            vm={vm}
            onKind={props.onKind}
            onItem={props.onItem}
            onMeal={props.onMeal}
            onKindChip={props.onKindChip}
          />
        ) : null}
        {vm.type === 'none' ? (
          <SearchNone
            vm={vm}
            part={props.part}
            onClear={() => props.onQuery?.('')}
            onKindChip={props.onKindChip}
          />
        ) : null}
      </Screen>
      {field === 'native' ? null : (
        <SearchBar
          mode={field}
          query={props.query}
          onChangeText={props.onQuery}
          onSubmit={props.onSubmit}
          onFocus={props.onFocus}
          onCancel={props.onCancel}
          onLeave={props.onLeave}
          backTab={props.backTab}
          candidates={props.candidates}
          strip={props.strip}
          autoFocus={props.autoFocus}
        />
      )}
    </View>
  )
}
