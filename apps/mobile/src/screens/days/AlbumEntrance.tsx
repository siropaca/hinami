import { View } from 'react-native'
import { CardRow, CardShell, CardWords } from '../../components/Card'
import { ItemThumb } from '../../components/ItemThumb'
import { useSpace } from '../../theme/theme'
import { AlbumBook } from './AlbumBook'
import { slipTitle } from './TitleSlip'
import type { AlbumEntranceVM } from './types'

/** Size of each print under the sentence. */
const printSize = 44

/** How many prints follow the sentence. */
const printCount = 3

/**
 * What an album's entrance says, inside a card: the small closed album, the sentence as the
 * card's title (明朝, like every card) with prints under it. The 日々 card and the entrance on カレンダー
 * draw the same thing; the album's name is the card's running head, and the card adds the arrow.
 * @returns The row.
 */
export function AlbumNotice({ album }: { readonly album: AlbumEntranceVM }) {
  const s = useSpace()
  const slip = album.year
    ? { year: album.year, season: album.season }
    : slipTitle(album.title)
  return (
    <CardRow lead={<AlbumBook slip={slip.season ?? slip.year} />}>
      <CardWords title={album.note}>
        <View style={{ flexDirection: 'row', gap: s('space1') }}>
          {album.thumbs.slice(0, printCount).map((t) => (
            <ItemThumb key={t.itemId} t={t} size={printSize} />
          ))}
        </View>
      </CardWords>
    </CardRow>
  )
}

/**
 * The entrance to a season's album where the seasons change on カレンダー: the same card as on 日々,
 * with the album's name in the running head. The album opens at its cover.
 */
export function AlbumEntrance({
  album,
  onOpen,
}: {
  readonly album: AlbumEntranceVM
  readonly onOpen?: (id: string) => void
}) {
  return (
    <CardShell
      head={album.title}
      onOpen={() => onOpen?.(album.id)}
      a11yLabel={`${album.title}、${album.note}`}
      a11yHint="アルバムを開きます"
    >
      <AlbumNotice album={album} />
    </CardShell>
  )
}
