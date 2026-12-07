import { radius, stampSize } from '@hinami/design'
import { Pressable, Text as RNText, View } from 'react-native'
import { SectionHeading } from '../components/Controls'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { FadeIn, PressableScale } from '../components/Motion'
import {
  SelectionRibbon,
  selectedA11y,
  useSpreadSelected,
} from '../components/Ribbon'
import { Sample } from '../components/Sample'
import { gridColumns, Screen, useContentWidth } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../theme/theme'
import type { KindTileVM, TasteVM } from './types'

/** The achievement card at the top of 好み: the stamp pressed last and its name. */
export function AchievementCard({
  vm,
  onPress,
}: {
  readonly vm: TasteVM['achievements']
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const latest = vm.stamps[0]
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`しるし、${vm.note}`}
      style={({ pressed }) => ({
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
        padding: s('space4'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space4'),
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {latest ? (
        <AchievementStamp
          shape={latest.shape}
          size={stampSize.stampCard}
          subject={latest.subject}
          date={latest.date}
          bottom={latest.bottom}
          tilt={latest.tilt}
        />
      ) : (
        <AchievementStamp
          shape="circle"
          size={stampSize.stampCard}
          subject="しるし"
          bottom=""
          progress={0}
        />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="name">しるし</Text>
        <Text variant="caption" color="inkSecondary" numberOfLines={2}>
          {vm.note}
        </Text>
      </View>
      <Icon name="forward" size={16} color="inkSecondary" />
    </Pressable>
  )
}

/** Cloth and paper of the books: objects, so they keep their colors in both papers. */
const book = {
  cloth: '#2A251F',
  clothEdge: '#3B342C',
  spine: '#1E1A16',
  slip: '#F2ECE1',
  slipInk: '#16130F',
  foil: '#B8995F',
} as const

/**
 * Where the selection ribbon lies on a book: inside its fore edge, on the cloth beside the print,
 * the way a bookmark's ribbon runs down the book and hangs out at its foot (the ribbon's edge is
 * measured out to the binding, so a negative one lies inside the book).
 */
const bookRibbonEdge = -3

/**
 * One kind page on the shelf, bound as a small cloth book: the print of いまのいちばん set into
 * the cover and a paper title slip (題簽) with the kind's name. The best item's name sits under it.
 * On the left page of a spread, the book open on the right page carries the selection ribbon.
 */
export function KindTile({
  tile,
  size,
  onPress,
}: {
  readonly tile: KindTileVM
  readonly size: number
  readonly onPress?: (id: string) => void
}) {
  const s = useSpace()
  const { platform } = useTheme()
  const w = size
  const pad = Math.round(w * 0.09)
  const spine = Math.max(4, Math.round(w * 0.045))
  const print = w - pad * 2 - spine
  const slipH = Math.round(w * 0.26)
  const h = pad + print + pad * 0.8 + slipH + pad
  const f = Math.max(11, Math.round(w * 0.105))
  const selected = useSpreadSelected(tile.kindId)
  return (
    <PressableScale
      onPress={() => onPress?.(tile.kindId)}
      accessibilityRole="button"
      accessibilityLabel={`${tile.name}のページ${tile.bestName ? `、いちばんは${tile.bestName}` : ''}`}
      {...selectedA11y(selected)}
      style={{ width: w, gap: s('space2') }}
    >
      <View>
        <View
          style={{
            width: w,
            height: h,
            borderRadius: 3,
            backgroundColor: book.cloth,
            borderWidth: 0.5,
            borderColor: book.clothEdge,
            flexDirection: 'row',
            overflow: 'hidden',
          }}
        >
          <View style={{ width: spine, backgroundColor: book.spine }} />
          <View
            style={{
              flex: 1,
              padding: pad,
              paddingBottom: 0,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                padding: 2,
                backgroundColor: book.slip,
                borderRadius: 1,
              }}
            >
              <ItemThumb t={tile.cover} size={print - 4} showKind={false} />
            </View>
            <View
              style={{
                marginTop: Math.round(pad * 0.8),
                width: '78%',
                height: slipH,
                backgroundColor: book.slip,
                borderRadius: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 0.5,
                borderColor: book.foil,
              }}
            >
              <RNText
                numberOfLines={1}
                adjustsFontSizeToFit
                allowFontScaling={false}
                style={{
                  ...fontOf('minchoBold', platform),
                  fontSize: f,
                  color: book.slipInk,
                  letterSpacing: f * 0.08,
                }}
              >
                {tile.name}
              </RNText>
            </View>
          </View>
        </View>
        <SelectionRibbon selected={selected} edge={bookRibbonEdge} rise={0} />
      </View>
      <Text variant="caption" color="inkSecondary" numberOfLines={1}>
        {tile.bestName ?? `${tile.count}品`}
      </Text>
    </PressableScale>
  )
}

/**
 * Kinds with one record lie under the shelf as loose sheets, not bound yet (仮綴じ). The second
 * record of the same kind binds the sheet into a book.
 */
export function LooseSheets({ sheets }: { readonly sheets: TasteVM['loose'] }) {
  const s = useSpace()
  const { colors } = useTheme()
  if (sheets.length === 0) return null
  return (
    <View style={{ gap: s('space3') }}>
      <SectionHeading title="まだ綴じていない紙" />
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space3') }}
      >
        {sheets.map((sh, i) => (
          <View
            key={sh.kindId}
            accessible
            accessibilityLabel={`${sh.name}、1品`}
            style={{
              width: 96,
              padding: 6,
              paddingBottom: 8,
              gap: 4,
              backgroundColor: colors.paper,
              borderWidth: 1,
              borderColor: colors.rule,
              borderRadius: 1,
              transform: [{ rotate: `${((i * 37) % 5) - 2}deg` }],
            }}
          >
            <ItemThumb t={sh.thumb} size={82} />
            <Text variant="nameSmall" numberOfLines={1} align="center">
              {sh.name}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="footnote" color="inkSecondary">
        同じ種類をもう一品残すと、一冊に綴じられます。
      </Text>
    </View>
  )
}

/** Props of TasteScreen. */
export interface TasteScreenProps {
  readonly vm: TasteVM
  readonly onAchievements?: () => void
  readonly onKind?: (kindId: string) => void
  readonly onSort?: () => void
}

/**
 * 好み: the achievement card, then one page per kind, ordered by how often it is liked.
 * Each cover is the item the user likes best now, so the shelf changes as tastes grow.
 */
export function TasteScreen({
  vm,
  onAchievements,
  onKind,
  onSort,
}: TasteScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  // The shelf follows how many pages there are: one page is a single large cover, two share the
  // width, three or more line up in threes (two at very large text).
  const count = vm.kinds.length
  const columns = gridColumns(
    count <= 1 ? 1 : count === 2 || scale >= 1.6 ? 2 : 3,
    width,
  )
  const gap = s('space3')
  const full = Math.floor((width - gap * (columns - 1)) / columns)
  // A lone book stands at a book's width, not across the page.
  const size = columns === 1 ? Math.min(full, 200) : full
  return (
    <Screen>
      <View style={{ height: 52 }} />
      <Text variant="titleLarge" accessibilityRole="header">
        好み
      </Text>
      <View style={{ height: s('space4') }} />
      <AchievementCard vm={vm.achievements} onPress={onAchievements} />
      <View style={{ height: s('space8') }} />
      {vm.kinds.length > 0 ? (
        <>
          <SectionHeading
            title={vm.shelfTitle ?? '「好き」の多い種類'}
            action="並べ替え"
            onAction={onSort}
          />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              columnGap: gap,
              rowGap: s('space6'),
            }}
          >
            {vm.kinds.map((k, i) => (
              <FadeIn key={k.kindId} index={i} once={`book-${k.kindId}`}>
                <KindTile tile={k} size={size} onPress={onKind} />
              </FadeIn>
            ))}
          </View>
        </>
      ) : (
        <TasteEmpty sample={vm.sample} />
      )}
      {vm.loose.length > 0 ? (
        <View style={{ marginTop: s('space8') }}>
          <LooseSheets sheets={vm.loose} />
        </View>
      ) : null}
    </Screen>
  )
}

/**
 * 好み before any kind has two records: the shelf's heading and one quiet sentence. Before the
 * very first record, sample books stand faint where the shelf will be, melting into the paper
 * along the row, with no label (as on 日々).
 */
export function TasteEmpty({
  sample,
}: {
  readonly sample?: TasteVM['sample']
}) {
  const s = useSpace()
  const width = useContentWidth()
  const gap = s('space3')
  const columns = gridColumns(3, width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  return (
    <View style={{ gap: s('space4') }}>
      <View>
        <SectionHeading title="「好き」の多い種類" />
        <Text variant="body" color="inkSecondary">
          同じ種類を2品残すと、ここにページができます。
        </Text>
      </View>
      {sample ? (
        <Sample label={sample.label} fade="across">
          <View style={{ flexDirection: 'row', gap }}>
            {sample.shelf.map((k) => (
              <KindTile key={k.kindId} tile={k} size={size} />
            ))}
          </View>
        </Sample>
      ) : null}
    </View>
  )
}
