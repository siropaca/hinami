import { radius } from '@hinami/design'
import { useState } from 'react'
import { View } from 'react-native'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PressableScale } from '../../components/Motion'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { Binding } from './Binding'
import { TitleSlip } from './TitleSlip'
import type { AlbumEntranceVM } from './types'

/**
 * The entrance to a season's album where the seasons change on 暦: the closed album itself,
 * small — an ink board with a stitched spine, the title on a pasted paper slip (題簽), and two
 * prints pasted beside it. The same object opens as the album's cover.
 */
export function AlbumEntrance({
  album,
  onOpen,
}: {
  readonly album: AlbumEntranceVM
  readonly onOpen?: (id: string) => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const [h, setH] = useState(92)
  const stacked = scale >= 1.3
  const prints = album.thumbs.slice(0, stacked ? 3 : 2)
  const [year, ...rest] = album.title.split(' ')
  const name = rest.join(' ')
  return (
    <PressableScale
      onPress={() => onOpen?.(album.id)}
      accessibilityRole="button"
      accessibilityLabel={`${album.title}、${album.note}`}
      accessibilityHint="アルバムを開きます"
      onLayout={(e) => setH(Math.round(e.nativeEvent.layout.height))}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.ink,
        borderRadius: radius.radiusPhoto,
        overflow: 'hidden',
        minHeight: 92,
      }}
    >
      <Binding height={h} width={24} tone="cover" />
      <View
        style={{
          flex: 1,
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'stretch' : 'center',
          gap: s('space3'),
          paddingVertical: s('space3'),
          paddingHorizontal: s('space3'),
        }}
      >
        <View style={{ flex: stacked ? undefined : 1 }}>
          <TitleSlip>
            {stacked && name ? (
              <>
                <Text variant="footnote" color="inkSecondary">
                  {year}
                </Text>
                <Text variant="name">{name}</Text>
              </>
            ) : (
              <Text variant="name">{album.title}</Text>
            )}
            <Text variant="caption" color="inkSecondary">
              {album.note}
            </Text>
          </TitleSlip>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {prints.map((t) => (
            <View
              key={t.itemId}
              style={{
                padding: 2,
                backgroundColor: colors.paper,
                borderRadius: radius.radiusPhoto,
              }}
            >
              <ItemThumb t={t} size={38} />
            </View>
          ))}
          <View style={{ marginLeft: s('space1') }}>
            <Icon name="forward" size={14} color="paper" />
          </View>
        </View>
      </View>
    </PressableScale>
  )
}
