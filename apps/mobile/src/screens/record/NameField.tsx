import { emWidth } from '@hinami/design'
import { type ReactNode, useState } from 'react'
import { TextInput, type TextInputInstance, View } from 'react-native'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { RecordItemVM } from './types'

/**
 * The name field: a mincho line ruled in ink, as tall as its lines. Every field without a name
 * shows the question and examples, so no field is a bare line; the examples follow the item's kind
 * (カレー → チキンカレー、カツカレー), so a page of many photos does not repeat one line, and each
 * says what a name is like for that plate. They stay while it is written and
 * go once it has a name. 外す and the item's 「…」 sit at the right of the label's line.
 * @returns Field.
 */
export function NameField({
  item,
  width,
  last,
  inputRef,
  trailing,
  onName,
  onNext,
  onFocus,
  onBlur,
  autoFocus,
}: {
  readonly item: RecordItemVM
  /** Width of the field, to size it to its lines. */
  readonly width: number
  /** No name after it: the return key says 完了. */
  readonly last: boolean
  readonly inputRef?: (input: TextInputInstance | null) => void
  readonly trailing?: ReactNode
  readonly onName?: (name: string) => void
  readonly onNext?: () => void
  readonly onFocus?: () => void
  readonly onBlur?: () => void
  readonly autoFocus?: boolean
}) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const [focused, setFocused] = useState(false)
  const nameSize = 20 * scale
  const nameLines = Math.min(
    4,
    Math.max(1, Math.ceil((emWidth(item.name) * nameSize) / (width - 4))),
  )
  return (
    <View style={{ gap: s(2) }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space4'),
          minHeight: 28,
          // The 「…」 menu opens down from this line, over the field and the examples under it.
          zIndex: 1,
        }}
      >
        <Text variant="footnote" color="inkSecondary" style={{ flex: 1 }}>
          名前
        </Text>
        {trailing}
      </View>
      <TextInput
        ref={inputRef}
        value={item.name}
        onChangeText={onName}
        onFocus={() => {
          setFocused(true)
          onFocus?.()
        }}
        onBlur={() => {
          setFocused(false)
          onBlur?.()
        }}
        autoFocus={autoFocus}
        placeholder="何を口にしましたか？"
        placeholderTextColor={colors.inkPlaceholder}
        accessibilityLabel="名前"
        accessibilityHint={
          item.photo ? undefined : '名前を入力すると、種類を推定します'
        }
        returnKeyType={last ? 'done' : 'next'}
        multiline
        scrollEnabled={false}
        blurOnSubmit
        onSubmitEditing={onNext}
        style={{
          ...fontOf('mincho', platform),
          fontSize: nameSize,
          lineHeight: 28 * scale,
          height: nameLines * 28 * scale + 12,
          color: colors.ink,
          paddingVertical: 6,
          borderBottomWidth: 1,
          borderBottomColor: colors.ink,
          // The field is sized to its lines and never scrolls: no scroll bar on the web.
          overflow: 'hidden',
        }}
      />
      {focused || !item.name.trim() ? (
        <Text variant="caption" color="inkSecondary">
          {item.example}
        </Text>
      ) : null}
    </View>
  )
}
