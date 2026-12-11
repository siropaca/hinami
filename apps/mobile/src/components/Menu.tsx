import { emWidth, type IconName } from '@hinami/design'
import { Fragment } from 'react'
import { Pressable, View, type ViewStyle } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Glass } from './Glass'
import { Icon } from './Icon'
import { Text } from './Text'

/** One action of a 「…」 menu. */
export interface MenuItem {
  readonly label: string
  /** What the action does, in a line under the label (iOS menus' subtitle). */
  readonly note?: string
  /** Read aloud after the label. */
  readonly hint?: string
  /** Draw a line above it: the actions under it are of another kind (for good, not for now). */
  readonly section?: boolean
  /** The symbol at the row's right, as the OS menu draws an item's image. */
  readonly icon?: IconName
  readonly onPress: () => void
}

/** The menu is as wide as its longest line, up to this; longer lines wrap. */
const menuMaxWidth = 340

/** Side padding of a menu row. */
const rowInset = 16

/** Size of an item's symbol. */
const iconSize = 20

/**
 * The glass menu a 「…」 opens (the album's pages, the card at the top of 日々). On iOS it is the
 * OS menu (UIMenu); this draws it the same way: an optional title in small grey (whose menu it
 * is, when it covers what it belongs to), rows of 44pt or more, a line between kinds of actions,
 * and a line under a label that says what it does.
 * @returns The menu, positioned by the caller.
 */
export function MenuPanel({
  items,
  title,
  style,
  onDone,
}: {
  readonly items: readonly MenuItem[]
  readonly title?: string
  /** Where the menu sits (absolute, beside or under its button). */
  readonly style?: ViewStyle
  /** Called after an action is chosen (the menu closes). */
  readonly onDone?: () => void
}) {
  const { colors, textScale } = useTheme()
  const s = useSpace()
  // Japanese lines: about one em of the line's size a character.
  const longest = Math.max(
    ...items.map((i) =>
      Math.max(
        emWidth(i.label) * 17,
        ...(i.note?.split('\n') ?? []).map((l) => emWidth(l) * 13),
      ),
    ),
    title ? emWidth(title) * 13 : 0,
  )
  // Room for the symbols at the right, when the items have them.
  const iconRoom = items.some((i) => i.icon) ? iconSize + 16 : 0
  const width = Math.min(
    menuMaxWidth,
    Math.ceil(longest * textScale) + rowInset * 2 + 4 + iconRoom,
  )
  return (
    <Glass
      accessibilityRole="menu"
      accessibilityLabel={title}
      style={[
        {
          position: 'absolute',
          width,
          borderRadius: 22,
          paddingVertical: 6,
          zIndex: 30,
        },
        style,
      ]}
    >
      {title ? (
        <Text
          variant="footnote"
          color="inkSecondary"
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            paddingHorizontal: rowInset,
            paddingTop: s('space1'),
            paddingBottom: s('space1'),
          }}
        >
          {title}
        </Text>
      ) : null}
      {items.map((item) => (
        <Fragment key={item.label}>
          {item.section ? (
            <View
              style={{
                // As the OS menu's separator: a faint line of the text's grey, which reads on
                // the glass over both papers (the paper's rule disappears on the dark one).
                height: 1,
                marginHorizontal: rowInset,
                marginVertical: 6,
                backgroundColor: colors.inkSecondary,
                opacity: 0.28,
              }}
            />
          ) : null}
          <Pressable
            onPress={() => {
              onDone?.()
              item.onPress()
            }}
            accessibilityRole="menuitem"
            accessibilityHint={item.hint ?? item.note}
            style={({ pressed }) => ({
              minHeight: 44,
              paddingHorizontal: rowInset,
              paddingVertical: item.note ? s('space2') : 0,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <View style={{ flex: 1 }}>
              <Text variant="body">{item.label}</Text>
              {item.note ? (
                <Text variant="footnote" color="inkSecondary">
                  {item.note}
                </Text>
              ) : null}
            </View>
            {item.icon ? (
              <Icon name={item.icon} size={iconSize} color="ink" />
            ) : null}
          </Pressable>
        </Fragment>
      ))}
    </Glass>
  )
}
