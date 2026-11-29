import { radius, stampSize } from '@hinami/design'
import { Pressable, View } from 'react-native'
import { GlassIconButton, SectionHeading } from '../components/Controls'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { FadeIn, PressableScale } from '../components/Motion'
import { Screen, useContentWidth } from '../components/Screen'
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
      accessibilityLabel={`実績、${vm.note}`}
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
          top={latest.top}
          date={latest.date}
          bottom={latest.bottom}
          tilt={latest.tilt}
        />
      ) : (
        <AchievementStamp
          shape="circle"
          size={stampSize.stampCard}
          top="実績"
          bottom=""
          progress={0}
        />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="name">実績</Text>
        <Text variant="caption" color="inkSecondary" numberOfLines={2}>
          {vm.note}
        </Text>
      </View>
      <Icon name="forward" size={16} color="inkSecondary" />
    </Pressable>
  )
}

/** One kind page on the shelf: the cover (いまのいちばん), the kind and the best item. */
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
  return (
    <PressableScale
      onPress={() => onPress?.(tile.kindId)}
      accessibilityRole="button"
      accessibilityLabel={`${tile.name}の頁${tile.bestName ? `、いちばんは${tile.bestName}` : ''}`}
      style={{ width: size, gap: s('space2') }}
    >
      <ItemThumb t={tile.cover} size={size} showKind={false} />
      <View style={{ gap: 0 }}>
        <Text variant="name" numberOfLines={1}>
          {tile.name}
        </Text>
        <Text variant="caption" color="inkSecondary" numberOfLines={1}>
          {tile.bestName ?? `${tile.count} 品`}
        </Text>
      </View>
    </PressableScale>
  )
}

/** Props of TasteScreen. */
export interface TasteScreenProps {
  readonly vm: TasteVM
  readonly onAchievements?: () => void
  readonly onKind?: (kindId: string) => void
  readonly onSort?: () => void
  readonly onMore?: () => void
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
  onMore,
}: TasteScreenProps) {
  const s = useSpace()
  const width = useContentWidth()
  const scale = useTextScale()
  // The shelf follows how many pages there are: one page is a single large cover, two share the
  // width, three or more line up in threes (two at very large text).
  const count = vm.kinds.length
  const columns = count <= 1 ? 1 : count === 2 || scale >= 1.6 ? 2 : 3
  const gap = s('space3')
  const size = Math.floor((width - gap * (columns - 1)) / columns)
  return (
    <Screen>
      <View
        style={{
          height: 52,
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'center',
        }}
      >
        <GlassIconButton icon="more" label="その他の操作" onPress={onMore} />
      </View>
      <Text variant="titleLarge" accessibilityRole="header">
        好み
      </Text>
      <View style={{ height: s('space4') }} />
      <AchievementCard vm={vm.achievements} onPress={onAchievements} />
      <View style={{ height: s('space8') }} />
      {vm.kinds.length > 0 ? (
        <>
          <SectionHeading
            title={vm.shelfTitle ?? 'よく好きと残す種類'}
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
              <FadeIn key={k.kindId} index={i}>
                <KindTile tile={k} size={size} onPress={onKind} />
              </FadeIn>
            ))}
          </View>
        </>
      ) : (
        <TasteEmpty />
      )}
      {vm.others > 0 ? (
        <View style={{ marginTop: s('space8'), gap: s('space2') }}>
          <Text variant="footnote" color="inkSecondary">
            {`ほかに ${vm.others} の種類を残しています。同じ種類を 2 品残すと、頁ができます。`}
          </Text>
        </View>
      ) : null}
    </Screen>
  )
}

/** 好み before any kind has two records. */
export function TasteEmpty() {
  const s = useSpace()
  return (
    <View style={{ gap: s('space3'), paddingVertical: s('space6') }}>
      <Text variant="heading">種類ごとの頁は、まだありません</Text>
      <Text variant="body" color="inkSecondary">
        同じ種類を 2
        品残すと、ここに頁ができます。いちばん好きな一品が、頁の表紙になります。
      </Text>
    </View>
  )
}
