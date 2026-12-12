import { emWidth } from '@hinami/design'
import type { ReactNode } from 'react'
import { TextInput, type TextInputInstance, View } from 'react-native'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import type { RecordItemVM } from './types'

/**
 * The name field: a mincho line ruled in ink, as tall as its lines. The question and the examples
 * stand only on the field being written (the next one to write when none is): the others carry
 * only their label, so a page of many photos does not read as a column of blanks. 外す and the
 * item's 「…」 sit at the right of the label's line.
 * @returns Field.
 */
export function NameField({
  item,
  width,
  asking,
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
  /** Shows the question and the examples. */
  readonly asking: boolean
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
        onFocus={onFocus}
        onBlur={onBlur}
        autoFocus={autoFocus}
        placeholder={asking ? '何を口にしましたか？' : undefined}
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
      {asking ? (
        <Text variant="caption" color="inkSecondary">
          例: だし巻き、本日のブレンド、純米吟醸
        </Text>
      ) : null}
    </View>
  )
}
