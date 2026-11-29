import { radius } from '@hinami/design'
import { useState } from 'react'
import { View } from 'react-native'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PressableScale } from '../../components/Motion'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { Binding } from './Binding'
import { Cloth, slipTitle, TitleSlip } from './TitleSlip'
import type { AlbumEntranceVM } from './types'

/** The year on the small slip: Cormorant at its smallest size (28pt), capped like the month. */
const yearSize = { size: 28, lineHeight: 30, cap: 1.2 } as const

/**
 * The entrance to a season's album where the seasons change on 暦 (and the 日々 card): the
 * closed album itself, small. The same ink cloth in both papers, a stitched spine, the gold
 * title slip holding only the title (「2026」「秋」), the sentence written on the cloth beside
 * it, and two prints pasted on. The same object opens as the album's cover.
 */
export function AlbumEntrance({
  album,
  onOpen,
}: {
  readonly album: AlbumEntranceVM
  readonly onOpen?: (id: string) => void
}) {
  return (
    <Cloth>
      <EntranceBody album={album} onOpen={onOpen} />
    </Cloth>
  )
}

/**
 * The entrance drawn on the cloth.
 * @returns The closed album.
 */
function EntranceBody({
  album,
  onOpen,
}: {
  readonly album: AlbumEntranceVM
  readonly onOpen?: (id: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const [h, setH] = useState(100)
  const stacked = scale >= 1.3
  const prints = album.thumbs.slice(0, stacked ? 3 : 2)
  const slip = album.year
    ? { year: album.year, season: album.season }
    : slipTitle(album.title)
  const y = Math.min(scale, yearSize.cap)
  return (
    <PressableScale
      onPress={() => onOpen?.(album.id)}
      accessibilityRole="button"
      accessibilityLabel={`${album.title}、${album.note}`}
      accessibilityHint="アルバムを開きます"
      onLayout={(e) => setH(Math.round(e.nativeEvent.layout.height))}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.paper,
        borderRadius: radius.radiusPhoto,
        overflow: 'hidden',
        minHeight: 100,
      }}
    >
      <Binding height={h} width={24} tone="cover" />
      <View
        style={{
          flex: 1,
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'center',
          gap: s('space4'),
          paddingVertical: s('space3'),
          paddingHorizontal: s('space3'),
        }}
      >
        <TitleSlip>
          <Text
            variant="rank"
            color="paper"
            style={{
              fontSize: yearSize.size * y,
              lineHeight: yearSize.lineHeight * y,
            }}
          >
            {slip.year}
          </Text>
          {slip.season ? (
            <Text variant="name" color="paper" bold>
              {slip.season}
            </Text>
          ) : null}
        </TitleSlip>
        <Text
          variant="footnote"
          color="inkSecondary"
          style={stacked ? undefined : { flex: 1 }}
        >
          {album.note}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {prints.map((t) => (
            <View
              key={t.itemId}
              style={{
                padding: 2,
                backgroundColor: colors.ink,
                borderRadius: radius.radiusPhoto,
              }}
            >
              <ItemThumb t={t} size={38} />
            </View>
          ))}
          <View style={{ marginLeft: s('space1') }}>
            <Icon name="forward" size={14} color="ink" />
          </View>
        </View>
      </View>
    </PressableScale>
  )
}
