import { Pressable, ScrollView, View } from 'react-native'
import { TextLink } from '../../components/Controls'
import { Icon } from '../../components/Icon'
import { FadeIn, PressableScale } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace, useTextScale, useTheme } from '../../theme/theme'
import { CardBar, CardFooter, FieldRow } from './parts'
import type { MultiConfirmVM, MultiItemVM } from './types'

/** Props of MultiConfirmScreen. */
export interface MultiConfirmScreenProps {
  readonly vm: MultiConfirmVM
  readonly onClose?: () => void
  readonly onKeep?: () => void
  readonly onItem?: (photoKey: string) => void
  readonly onKind?: (photoKey: string) => void
  readonly onPlace?: (photoKey: string) => void
  readonly onToggle?: (photoKey: string) => void
}

/** Size of the prints in the list. */
const printSize = 76

/**
 * One photo of the list: the print, the kind (▾), what else is in it, and 外す / 戻す.
 * @returns Row.
 */
function ItemRow({
  it,
  onItem,
  onKind,
  onToggle,
}: {
  readonly it: MultiItemVM
  readonly onItem?: () => void
  readonly onKind?: () => void
  readonly onToggle?: () => void
}) {
  const s = useSpace()
  const stack = useTextScale() >= 1.3
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s('space3'),
        paddingVertical: s('space3'),
      }}
    >
      <PressableScale
        onPress={onItem}
        accessibilityRole="button"
        accessibilityLabel={`${it.kind.value}の確認カードを開く`}
        style={{ opacity: it.removed ? 0.3 : 1 }}
      >
        <Thumb photo={it.photo} size={printSize} />
      </PressableScale>
      <View
        style={{
          flex: 1,
          gap: s(2),
          opacity: it.removed ? 0.45 : 1,
        }}
      >
        <Pressable
          onPress={onKind}
          disabled={it.removed}
          accessibilityRole="button"
          accessibilityLabel={`種類、${it.kind.value}`}
          accessibilityHint="種類を選び直せます"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Text
            variant="name"
            color={it.kind.pending ? 'inkSecondary' : 'ink'}
            style={{ flexShrink: 1 }}
          >
            {it.kind.value}
          </Text>
          <Icon name="down" size={11} color="inkSecondary" />
        </Pressable>
        {it.removed ? (
          <Text variant="caption" color="inkSecondary">
            この写真は残しません
          </Text>
        ) : it.alsoIn.length > 0 ? (
          <Text variant="caption" color="inkSecondary">
            {`一緒に写っているもの: ${it.alsoIn.join('、')}`}
          </Text>
        ) : it.kind.note ? (
          <Text variant="caption" color="inkSecondary">
            {it.kind.note}
          </Text>
        ) : null}
        {stack ? (
          <TextLink onPress={onToggle} style={{ marginTop: s(4) }}>
            {it.removed ? '戻す' : '外す'}
          </TextLink>
        ) : null}
      </View>
      {stack ? null : (
        <TextLink onPress={onToggle} style={{ paddingTop: 2 }}>
          {it.removed ? '戻す' : '外す'}
        </TextLink>
      )}
    </View>
  )
}

/**
 * 確認 (複数枚): several photos from the library, grouped into meals by their time and place.
 * The place is fixed per meal; kinds are fixed in the list; a photo opens its own confirm card
 * for a memo. Photos can be taken out before keeping them all at once.
 */
export function MultiConfirmScreen({
  vm,
  onClose,
  onKeep,
  onItem,
  onKind,
  onPlace,
  onToggle,
}: MultiConfirmScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <CardBar
        onClose={onClose}
        center={
          <Text
            variant="subhead"
            numberOfLines={2}
            align="center"
            style={{ fontWeight: '600' }}
          >
            {vm.title}
          </Text>
        }
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: s('space2'),
          paddingBottom: s('space8'),
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="footnote" color="inkSecondary">
          写真の日時と場所で、食事ごとにまとめました。いらない写真は外せます。
        </Text>
        {vm.groups.map((g, gi) => (
          <FadeIn
            key={g.id}
            index={gi}
            style={{ marginTop: gi === 0 ? s('space6') : s('space10') }}
          >
            <Text variant="title" accessibilityRole="header">
              {g.when}
            </Text>
            <View style={{ marginTop: s('space2') }}>
              <Rule />
              <FieldRow
                label="場所"
                field={g.place}
                onPress={() => onPlace?.(g.firstKey)}
              />
              <Rule />
            </View>
            {g.items.map((it, i) => (
              <View key={it.key}>
                {i > 0 ? <Rule /> : null}
                <ItemRow
                  it={it}
                  onItem={() => onItem?.(it.key)}
                  onKind={() => onKind?.(it.key)}
                  onToggle={() => onToggle?.(it.key)}
                />
              </View>
            ))}
          </FadeIn>
        ))}
      </ScrollView>
      <CardFooter
        label={vm.count > 0 ? `${vm.count} 件を残す` : '残す写真がありません'}
        onPress={onKeep}
        disabled={vm.count === 0}
      />
    </View>
  )
}
