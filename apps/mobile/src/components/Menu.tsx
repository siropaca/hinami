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
  /**
   * The symbol before the label, where the iOS 26 menu draws an item's image (the icon comes
   * first, then the title). Give every item of a menu a symbol, or none of them (HIG "Menus":
   * a uniform treatment across the items of a group).
   */
  readonly icon?: IconName
  /**
   * It takes something away (外す, このページを外す): label and symbol in shu, as UIMenu draws a
   * destructive item in red (docs/design/patterns.md "破壊的な操作").
   */
  readonly destructive?: boolean
  readonly onPress: () => void
}

/** The menu is as wide as its longest line, up to this; longer lines wrap. */
const menuMaxWidth = 340

/** Side padding of a menu row. */
const rowInset = 16

/** Size of an item's symbol. */
const iconSize = 20

/**
 * The glass menu a 「…」 or ＋ opens (the album's pages, the card at the top of 日々, the strip's
 * ＋, the preview's 「…」). On iOS it is the OS menu (UIMenu) and follows UIKit; this draws it
 * the same way: an optional title in small grey (whose menu it is, when it covers what it belongs
 * to), rows of 44pt or more, the item's symbol before its label (iOS 26), a line between kinds of
 * actions, and a line under a label that says what it does.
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
  // A column for the symbols before the labels, when the items have them.
  const withIcons = items.some((i) => i.icon)
  const iconRoom = withIcons ? iconSize + 12 : 0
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
            {withIcons ? (
              <View
                style={{
                  width: iconSize,
                  alignItems: 'center',
                  alignSelf: item.note ? 'flex-start' : 'center',
                  marginTop: item.note ? 2 : 0,
                }}
              >
                {item.icon ? (
                  <Icon
                    name={item.icon}
                    size={iconSize}
                    color={item.destructive ? 'shu' : 'ink'}
                  />
                ) : null}
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text variant="body" color={item.destructive ? 'shu' : 'ink'}>
                {item.label}
              </Text>
              {item.note ? (
                <Text variant="footnote" color="inkSecondary">
                  {item.note}
                </Text>
              ) : null}
            </View>
          </Pressable>
        </Fragment>
      ))}
    </Glass>
  )
}
