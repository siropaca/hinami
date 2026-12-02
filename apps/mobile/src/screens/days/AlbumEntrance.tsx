import { radius } from '@hinami/design'
import { View } from 'react-native'
import { Icon } from '../../components/Icon'
import { ItemThumb } from '../../components/ItemThumb'
import { PressableScale } from '../../components/Motion'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { Binding } from './Binding'
import { Cloth, slipTitle, TitleSlip } from './TitleSlip'
import type { AlbumEntranceVM } from './types'

/**
 * The closed album drawn small, as an object beside a card's words: the same ink cloth, spine
 * and gold slip as the cover, at the size of a print. Its words do not grow with the text size.
 */
const book = { width: 56, height: 74, spine: 11 } as const

/** How many prints the entrance shows under its sentence. */
const printCount = 3

/** Size of each print under the sentence. */
const printSize = 40

/**
 * The closed album, small: ink cloth (the same in both papers), the stitched spine and the gold
 * title slip holding only the title (「2026」「秋」). It is the cover the album opens to, so the
 * entrance and the album read as one object. Decoration for VoiceOver: the card carries the title.
 * @returns The small album.
 */
export function AlbumBook({
  year,
  season,
}: {
  readonly year: string
  readonly season?: string
}) {
  return (
    <Cloth>
      <BookCover year={year} season={season} />
    </Cloth>
  )
}

/**
 * The small cover drawn on the cloth (inside Cloth, `paper` is the cloth).
 * @returns The cover.
 */
function BookCover({
  year,
  season,
}: {
  readonly year: string
  readonly season?: string
}) {
  const { colors } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: book.width,
        height: book.height,
        flexDirection: 'row',
        backgroundColor: colors.paper,
        borderRadius: radius.radiusPhoto,
        overflow: 'hidden',
      }}
    >
      <Binding height={book.height} width={book.spine} tone="cover" />
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 9 }}>
        <TitleSlip size="small">
          <Text
            variant="rank"
            color="paper"
            maxScale={1}
            style={{ fontSize: 13, lineHeight: 14 }}
          >
            {year}
          </Text>
          {season ? (
            <Text
              variant="nameSmall"
              color="paper"
              maxScale={1}
              style={{ fontSize: 10, lineHeight: 13 }}
            >
              {season}
            </Text>
          ) : null}
        </TitleSlip>
      </View>
    </View>
  )
}

/**
 * What an album's entrance says, on the paper of a card: the small closed album, the sentence on
 * one line with the first prints under it, and the arrow at the right. The 日々 card and the
 * entrance on 暦 draw the same thing.
 * @returns The row.
 */
export function AlbumNotice({ album }: { readonly album: AlbumEntranceVM }) {
  const s = useSpace()
  const slip = album.year
    ? { year: album.year, season: album.season }
    : slipTitle(album.title)
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: s('space3') }}
    >
      <AlbumBook year={slip.year} season={slip.season} />
      <View style={{ flex: 1, gap: s('space2') }}>
        <Text variant="subhead">{album.note}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {album.thumbs.slice(0, printCount).map((t) => (
            <ItemThumb key={t.itemId} t={t} size={printSize} />
          ))}
        </View>
      </View>
      <Icon name="forward" size={14} color="inkSecondary" />
    </View>
  )
}

/**
 * The entrance to a season's album where the seasons change on 暦: a card on the paper holding
 * the small closed album and what it binds. The album itself opens as the cover.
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
  return (
    <PressableScale
      onPress={() => onOpen?.(album.id)}
      accessibilityRole="button"
      accessibilityLabel={`${album.title}、${album.note}`}
      accessibilityHint="アルバムを開きます"
      scaleTo={0.985}
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusSlip,
        padding: s('space4'),
      }}
    >
      <AlbumNotice album={album} />
    </PressableScale>
  )
}
