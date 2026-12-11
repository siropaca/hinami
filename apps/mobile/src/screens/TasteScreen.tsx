import { radius, stampSize } from '@hinami/design'
import { Pressable, View } from 'react-native'
import { SectionHeading } from '../components/Controls'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { TabWordmark } from '../components/Logo'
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
import { useSpace, useTextScale, useTheme } from '../theme/theme'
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

/**
 * Where the selection ribbon lies on a kind: inside the print's right edge, hanging out at its
 * foot like a bookmark's ribbon (the ribbon's edge is measured out to the binding, so a negative
 * one lies inside the print).
 */
const printRibbonEdge = -3

/** Columns of the kinds kept only once, under the list (more and smaller than the list's). */
const singleColumns = 4

/**
 * One kind on 好み: the print of いまのいちばん, then the kind's name and how many were kept. Plain
 * prints like those on 日々, with no cloth book or title slip: the shelf of bound books read as
 * an album the kinds were put into, which did not come across. The list says how many, not which
 * is best: the cover already is, and the page tells the order (作り手の指摘). On the left page of
 * a spread, the kind open on the right page carries the selection ribbon.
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
  const selected = useSpreadSelected(tile.kindId)
  return (
    <PressableScale
      onPress={() => onPress?.(tile.kindId)}
      accessibilityRole="button"
      accessibilityLabel={`${tile.name}のページ、${tile.count}品`}
      {...selectedA11y(selected)}
      style={{ width: size, gap: s('space2') }}
    >
      <View>
        <ItemThumb t={tile.cover} size={size} showKind={false} />
        <SelectionRibbon selected={selected} edge={printRibbonEdge} rise={0} />
      </View>
      {/* The count follows the name, and drops under it whole when the line is too narrow. */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          columnGap: s('space2'),
        }}
      >
        <Text variant="nameSmall" numberOfLines={1} style={{ maxWidth: size }}>
          {tile.name}
        </Text>
        <Text variant="caption" color="inkSecondary" style={{ flexShrink: 0 }}>
          {`${tile.count}品`}
        </Text>
      </View>
    </PressableScale>
  )
}

/**
 * Kinds kept only once, under the list: small prints with the kind's name, not pressable yet (a
 * page with one item has nothing to rank). The second record of the same kind moves it up into
 * the list. Said in plain words, without the loose sheets waiting to be bound. The prints span
 * the page from margin to margin like the list above, not huddled on the left (作り手の指摘).
 */
export function SingleKinds({ kinds }: { readonly kinds: TasteVM['singles'] }) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  const gap = s('space3')
  const columns = gridColumns(scale >= 1.6 ? 3 : singleColumns, width)
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  if (kinds.length === 0) return null
  return (
    <View style={{ gap: s('space3') }}>
      <SectionHeading title="まだ1品の種類" />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: gap,
          rowGap: s('space4'),
        }}
      >
        {kinds.map((k) => (
          <View
            key={k.kindId}
            accessible
            accessibilityLabel={`${k.name}、1品`}
            style={{ width: size, gap: s('space1') }}
          >
            <ItemThumb t={k.thumb} size={size} />
            <Text variant="caption" numberOfLines={1}>
              {k.name}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="footnote" color="inkSecondary">
        同じ種類をもう1品記録すると、上の一覧に入ります。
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
  // A lone print stands at a print's width, not across the page.
  const size = columns === 1 ? Math.min(full, 200) : full
  return (
    <Screen header={<TabWordmark />}>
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
      {vm.singles.length > 0 ? (
        <View style={{ marginTop: s('space8') }}>
          <SingleKinds kinds={vm.singles} />
        </View>
      ) : null}
    </Screen>
  )
}

/**
 * 好み before any kind has two records: the shelf's heading and one quiet sentence. Before the
 * very first record, sample kinds stand faint where the list will be, melting into the paper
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
          同じ種類を2品記録すると、ここにページができます。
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
