import { ScrollView, View } from 'react-native'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import {
  FieldHint,
  GroupLabel,
  SheetHeading,
  SheetSearchField,
} from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { KindRowVM, KindSheetVM } from './types'

/** Props of KindSheet. */
export interface KindSheetProps {
  readonly onClose?: () => void
  readonly vm: KindSheetVM
  readonly onQuery?: (q: string) => void
  readonly onChoose?: (kindId: string) => void
}

/**
 * One kind as a chip: the name in mincho, a gold check when it is the one chosen. "その他" chips
 * keep their name in pale ink, since they are a place to put what the list does not have yet.
 * @returns Chip.
 */
function KindChip({
  row,
  onPress,
}: {
  readonly row: KindRowVM
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const other = row.id.startsWith('other:')
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={row.note ? `${row.name}、${row.note}` : row.name}
      accessibilityState={{ selected: row.selected }}
      style={{
        minHeight: 40,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: row.selected ? colors.gold : colors.rule,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {row.selected ? <Icon name="check" size={14} color="gold" /> : null}
      <View>
        <Text variant="name" color={other ? 'inkSecondary' : 'ink'}>
          {row.name}
        </Text>
        {row.note ? (
          <Text variant="caption2" color="inkSecondary">
            {row.note}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  )
}

/**
 * 種類を選ぶ: search the list HINAMI keeps (the middle of its three levels), or pick from the
 * kinds kept most. Fine kinds find their kind (醤油 → ラーメン). What the list does not have goes
 * to the nearest top level's その他; new kinds cannot be made here (kinds.md).
 */
export function KindSheet({ vm, onQuery, onChoose, onClose }: KindSheetProps) {
  const s = useSpace()
  let n = 0
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: s('space10'),
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <SheetHeading title="種類を選ぶ" onClose={onClose} />
      <View style={{ marginTop: s('space4') }}>
        <SheetSearchField
          value={vm.query}
          onChangeText={onQuery}
          placeholder="種類を探す"
        />
        {vm.query ? null : (
          <FieldHint text="純米や浅煎りのような、細かい名前でも探せます。" />
        )}
      </View>

      {!vm.query ? (
        <>
          <GroupLabel title="よく残す種類" />
          {vm.frequent.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: s('space2'),
              }}
            >
              {vm.frequent.map((r) => (
                <FadeIn key={r.id} index={n++}>
                  <KindChip row={r} onPress={() => onChoose?.(r.id)} />
                </FadeIn>
              ))}
            </View>
          ) : (
            <Text variant="subhead" color="inkSecondary">
              残すほど、よく残す種類がここに並びます。
            </Text>
          )}
        </>
      ) : null}

      {vm.noMatch ? (
        <Text
          variant="subhead"
          color="inkSecondary"
          style={{ marginTop: s('space5') }}
        >
          {`「${vm.query}」は、まだ一覧にありません。近い大分類の「その他」に入れておくと、一覧に加わったときに付け直されます。`}
        </Text>
      ) : null}

      {vm.groups.map((g) => (
        <View key={g.title}>
          <GroupLabel title={vm.noMatch ? 'その他' : g.title} />
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s('space2') }}
          >
            {g.rows.map((r) => (
              <FadeIn key={r.id} index={n++}>
                <KindChip row={r} onPress={() => onChoose?.(r.id)} />
              </FadeIn>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  )
}
