import { radius } from '@hinami/design'
import { Pressable, TextInput, View } from 'react-native'
import { fontOf, useSpace, useTextScale, useTheme } from '../theme/theme'
import { GlassIconButton } from './Controls'
import { Icon } from './Icon'
import { Text } from './Text'

/*
 * Parts shared by the sheets of every area: the heading row, the small label above a group, and
 * the search field. Each area keeps its own rows (record/parts.tsx, friends/parts.tsx).
 */

/** The heading row of a sheet: a mincho title, a note under it, and × at the right. */
export function SheetHeading({
  title,
  note,
  onClose,
}: {
  readonly title: string
  readonly note?: string
  readonly onClose?: () => void
}) {
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s('space3'),
        paddingTop: s('space3'),
      }}
    >
      <View style={{ flex: 1, gap: s(2), paddingTop: 6 }}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {note ? (
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        ) : null}
      </View>
      {onClose ? (
        <GlassIconButton icon="close" label="閉じる" onPress={onClose} />
      ) : null}
    </View>
  )
}

/**
 * The line shown with a search field before anything is typed: what can be searched, with
 * examples. The field's own placeholder stays a few words, so it never ends in 「…」 at larger
 * text sizes (小さな画面の決まり). Used under the sheets' fields and under the title of 検索.
 */
export function FieldHint({ text }: { readonly text: string }) {
  const s = useSpace()
  return (
    <Text
      variant="footnote"
      color="inkSecondary"
      style={{ marginTop: s('space2') }}
    >
      {text}
    </Text>
  )
}

/** A small label above a group of rows inside a sheet (ここで食べた). */
export function GroupLabel({
  title,
  note,
}: {
  readonly title: string
  readonly note?: string
}) {
  const s = useSpace()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: s('space2'),
        paddingTop: s('space6'),
        paddingBottom: s('space2'),
      }}
    >
      <Text variant="name" accessibilityRole="header">
        {title}
      </Text>
      {note ? (
        <Text variant="caption" color="inkSecondary">
          {note}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * The search field of a sheet (surface, field radius): the magnifier, the words, and the clear
 * button once something is typed, as UIKit's search field does.
 */
export function SheetSearchField({
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: {
  readonly value: string
  readonly onChangeText?: (t: string) => void
  readonly placeholder: string
  readonly autoFocus?: boolean
}) {
  const { colors, platform } = useTheme()
  const scale = useTextScale()
  return (
    <View
      style={{
        minHeight: 44,
        borderRadius: radius.radiusField,
        backgroundColor: colors.surface,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 12,
        paddingRight: value ? 4 : 12,
        gap: 8,
      }}
    >
      <Icon name="search" size={17} color="inkSecondary" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkPlaceholder}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={{
          flex: 1,
          ...fontOf('sans', platform),
          fontSize: 15 * scale,
          color: colors.ink,
          paddingVertical: 10,
          // The caret shows the focus; the browser's ring would box the field.
          outlineStyle: 'solid',
          outlineWidth: 0,
        }}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText?.('')}
          accessibilityRole="button"
          accessibilityLabel="消去"
          hitSlop={6}
          style={{
            width: 36,
            height: 36,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: colors.rule,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={10} color="inkSecondary" />
          </View>
        </Pressable>
      ) : null}
    </View>
  )
}
