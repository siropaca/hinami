import type { IconName } from '@hinami/design'
import { Pressable, ScrollView, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn } from '../../components/Motion'
import { Rule } from '../../components/Screen'
import { GroupLabel, SheetSearchField } from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import { ChoiceRow } from './parts'
import type { PlaceRowVM, PlaceSheetVM } from './types'

/**
 * Height of 場所の変更 over the preview: about two thirds of the screen, so the top of the photo stays
 * in view (recording.md "場所の変更").
 */
export const overPreviewDetent = 0.66

/** Props of PlaceSheet. */
export interface PlaceSheetProps {
  readonly vm: PlaceSheetVM
  readonly onQuery?: (q: string) => void
  /** The search field was touched: the sheet opens to its full height. */
  readonly onSearchFocus?: () => void
  /** A row, 家 (`home`), the area (`chosenArea`) or 名前の分からない店 (`unknown`). */
  readonly onChoose?: (rowId: string) => void
  /** The way out of the notice (位置情報の設定を開く). */
  readonly onNoticeAction?: () => void
}

/**
 * 場所の変更: the place of a record. The same sheet wherever it is opened (the preview's place
 * line, 場所を変更 on 日々, the strip, a meal). It has no title: 場所を変更 was just pressed, and
 * the search field says what to do. It keeps 場所を変更 as its name for VoiceOver. The search
 * field, then 家 and the area (西荻窪) always under it however many shops there are, then
 * 以前記録した店 (only when there are any) and 近くの店. Choosing the area keeps the meal at the
 * area with no shop: for a meal that is not at a shop (an office, a friend's home, a park), and to
 * take off a shop put on by itself. One press chooses and closes; closing without one leaves the
 * place as it was.
 * Production: 地図で選ぶ when the location is rough, and the buildings of a busy street with their
 * shops inside, come in at the top of 近くの店 (recording.md "場所の変更"); the mock does not draw
 * them yet.
 */
export function PlaceSheet({
  vm,
  onQuery,
  onSearchFocus,
  onChoose,
  onNoticeAction,
}: PlaceSheetProps) {
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1 }}
      accessibilityLabel="場所を変更"
      contentContainerStyle={{
        paddingTop: s('space3'),
        paddingHorizontal: 20,
        paddingBottom: s('space10'),
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {vm.notice ? (
        <View style={{ gap: s('space2') }}>
          <Text variant="subhead" color="inkSecondary">
            {vm.notice.text}
          </Text>
          {vm.notice.action ? (
            <TextLink
              onPress={onNoticeAction}
              style={{ alignSelf: 'flex-end' }}
            >
              {vm.notice.action}
            </TextLink>
          ) : null}
        </View>
      ) : null}
      <View style={{ marginTop: vm.notice ? s('space4') : 0 }}>
        <SheetSearchField
          value={vm.query}
          onChangeText={onQuery}
          onFocus={onSearchFocus}
          placeholder="店名で検索"
        />
      </View>
      <View
        style={{
          marginTop: s('space3'),
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: s('space2'),
        }}
      >
        <PlaceChip
          icon="home"
          label="家"
          selected={vm.home}
          onPress={() => onChoose?.('home')}
        />
        {vm.area ? (
          <PlaceChip
            icon="pin"
            label={vm.area}
            hint="店を選ばず、地域名で記録します"
            selected={vm.chosenArea}
            onPress={() => onChoose?.('chosenArea')}
          />
        ) : null}
      </View>
      {vm.homeHint ? (
        <Text
          variant="caption"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          {vm.homeHint}
        </Text>
      ) : null}

      {vm.visited.length > 0 ? (
        <>
          <GroupLabel title="以前記録した店" />
          <Rows rows={vm.visited} onChoose={onChoose} />
        </>
      ) : null}
      {vm.near.length > 0 || vm.noMatch ? (
        <>
          <GroupLabel title={vm.query ? '検索の結果' : '近くの店'} />
          {vm.noMatch ? (
            <Text
              variant="subhead"
              color="inkSecondary"
              style={{ paddingBottom: s('space2') }}
            >
              {`「${vm.query}」という名前の店は、近くに見つかりませんでした。この名前で店を追加できます。`}
            </Text>
          ) : null}
          <Rows rows={vm.near} first={vm.visited.length} onChoose={onChoose} />
        </>
      ) : null}
      {vm.unknownShop ? (
        <>
          <Rule style={{ marginTop: s('space2') }} />
          <ChoiceRow
            icon="shop"
            name="名前の分からない店にする"
            note="名前は、あとからいまの食事のシートで入れられます"
            onPress={() => onChoose?.('unknown')}
          />
        </>
      ) : null}
    </ScrollView>
  )
}

/**
 * A list of places, a hairline between each.
 * @returns Rows.
 */
function Rows({
  rows,
  first = 0,
  onChoose,
}: {
  readonly rows: readonly PlaceRowVM[]
  /** Index of the first row among all the sheet's rows, for the order they fade in. */
  readonly first?: number
  readonly onChoose?: (id: string) => void
}) {
  return rows.map((r, i) => (
    <FadeIn key={r.id} index={first + i}>
      {i > 0 ? <Rule /> : null}
      <ChoiceRow
        icon={r.icon}
        name={r.name}
        note={r.note}
        selected={r.selected}
        onPress={() => onChoose?.(r.id)}
      />
    </FadeIn>
  ))
}

/**
 * 家 or the area, as a chip under the search field: always there, however many shops are near.
 * The one that is the value now is filled with ink.
 * @returns Chip.
 */
function PlaceChip({
  icon,
  label,
  hint,
  selected,
  onPress,
}: {
  readonly icon: IconName
  readonly label: string
  /** Read after the label: what choosing it does, when the label alone does not say. */
  readonly hint?: string
  readonly selected: boolean
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => ({
        minHeight: 40,
        borderRadius: 20,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: selected ? colors.ink : colors.rule,
        backgroundColor: selected
          ? colors.ink
          : pressed
            ? colors.surface
            : 'transparent',
      })}
    >
      <Icon name={icon} size={16} color={selected ? 'paper' : 'inkSecondary'} />
      <Text variant="subhead" color={selected ? 'paper' : 'ink'}>
        {label}
      </Text>
    </Pressable>
  )
}
