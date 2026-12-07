import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { GlassIconButton } from '../../components/Controls'
import { Glass } from '../../components/Glass'
import { useSideBand } from '../../components/PhoneFrame'
import { Text } from '../../components/Text'
import { useTheme } from '../../theme/theme'

/** One action of the album's menu. */
export interface AlbumMenuItem {
  readonly label: string
  /** Read aloud after the label. */
  readonly hint?: string
  readonly onPress: () => void
}

/** Props of AlbumMenu. */
export interface AlbumMenuProps {
  readonly items: readonly AlbumMenuItem[]
  /** Open from the start (the gallery shows it open). */
  readonly initiallyOpen?: boolean
}

/** The menu is as wide as its longest label on one line, up to this; longer labels wrap. */
const menuMaxWidth = 340

/** Side padding of a menu row. */
const rowInset = 16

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
  const { textScale } = useTheme()
  const [open, setOpen] = useState(initiallyOpen ?? false)
  if (items.length === 0) return null
  // Japanese labels: about one em (the body's 17pt) a character.
  const longest = Math.max(...items.map((i) => i.label.length))
  const width = Math.min(
    menuMaxWidth,
    Math.ceil(longest * 17 * textScale) + rowInset * 2 + 4,
  )
  return (
    <View>
      <GlassIconButton
        icon="more"
        label="その他の操作"
        onPress={() => setOpen((o) => !o)}
      />
      {open ? (
        <Glass
          accessibilityRole="menu"
          style={{
            position: 'absolute',
            ...(band
              ? { top: 0, right: buttonSize + 10 }
              : { top: buttonSize + 8, right: 0 }),
            width,
            borderRadius: 22,
            paddingVertical: 6,
            zIndex: 30,
          }}
        >
          {items.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => {
                setOpen(false)
                item.onPress()
              }}
              accessibilityRole="menuitem"
              accessibilityHint={item.hint}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: rowInset,
                justifyContent: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text variant="body">{item.label}</Text>
            </Pressable>
          ))}
        </Glass>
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
    onPress,
  }
}
