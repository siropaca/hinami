import { useState } from 'react'
import { View } from 'react-native'
import { GlassIconButton } from '../../components/Controls'
import { type MenuItem, MenuPanel } from '../../components/Menu'
import { useSideBand } from '../../components/PhoneFrame'

/** One action of the album's menu. */
export type AlbumMenuItem = MenuItem

/** Props of AlbumMenu. */
export interface AlbumMenuProps {
  readonly items: readonly AlbumMenuItem[]
  /** Open from the start (the gallery shows it open). */
  readonly initiallyOpen?: boolean
}

/** Size of the round glass buttons of the navigation row and the side band. */
const buttonSize = 44

/**
 * 「…」 of the album: the actions on the pages in view (このページを外す), kept off the pages so a
 * page holds only its prints and the owner's words, as a bound album does, and the owner's words
 * keep their place at its foot. A glass menu opens from the button: under it on a phone, beside it
 * in the side band of an iPhone Duo. On iOS it is the OS's menu on the toolbar's button. Nothing
 * is drawn when no page in view can be taken out (the cover, あとがき).
 * @returns The button and its menu, for the navigation row's right side.
 */
export function AlbumMenu({ items, initiallyOpen }: AlbumMenuProps) {
  const band = useSideBand()
  const [open, setOpen] = useState(initiallyOpen ?? false)
  if (items.length === 0) return null
  return (
    <View>
      <GlassIconButton
        icon="more"
        label="その他の操作"
        onPress={() => setOpen((o) => !o)}
      />
      {open ? (
        <MenuPanel
          items={items}
          onDone={() => setOpen(false)}
          style={
            band
              ? { top: 0, right: buttonSize + 10 }
              : { top: buttonSize + 8, right: 0 }
          }
        />
      ) : null}
    </View>
  )
}

/**
 * The menu's action that takes a page out of the album (it can be put back from あとがき).
 * @param title - The page's title, named when two pages are in view (a spread).
 * @param onPress - Takes the page out.
 * @returns The action.
 */
export function hidePageItem(
  title: string | undefined,
  onPress: () => void,
): AlbumMenuItem {
  return {
    label: title ? `「${title}」のページを外す` : 'このページを外す',
    hint: 'あとがきのページから戻せます',
    // The page leaves the album: destructive, in shu, though あとがき can put it back.
    destructive: true,
    onPress,
  }
}
