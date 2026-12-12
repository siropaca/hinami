import { Pressable, ScrollView, View } from 'react-native'
import { ItemThumb } from '../../components/ItemThumb'
import { FadeIn } from '../../components/Motion'
import { Thumb } from '../../components/Photo'
import { Rule } from '../../components/Screen'
import { GroupLabel, SheetHeading } from '../../components/SheetParts'
import { Text } from '../../components/Text'
import { useSpace, useTheme } from '../../theme/theme'
import type { JoinSheetVM } from './types'

/** Props of JoinSheet. */
export interface JoinSheetProps {
  readonly vm: JoinSheetVM
  readonly onChoose?: (key: string) => void
}

/** One item to join to: its photo, and its name (or its kind while it has none). */
function ItemRow({
  item,
  onPress,
}: {
  readonly item: JoinSheetVM['meals'][number]['items'][number]
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[item.name, item.note].filter(Boolean).join('、')}
      style={({ pressed }) => ({
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        paddingVertical: s('space2'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      {item.photo ? (
        <Thumb photo={item.photo} size={48} />
      ) : item.slip ? (
        <ItemThumb t={item.slip} size={48} />
      ) : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="name" numberOfLines={2}>
          {item.name}
        </Text>
        {item.note ? (
          <Text variant="caption" color="inkSecondary">
            {item.note}
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
}

/**
 * 品を選ぶ (ほかの品とまとめる): the other items on the record form, by meal as the page shows
 * them, each with its photo, so the one to join is found by sight in whatever order the photos were
 * taken. The photo being joined stands by the question.
 */
export function JoinSheet({ vm, onChoose }: JoinSheetProps) {
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingBottom: s('space8'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <SheetHeading title="どの品とまとめますか？" />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
          marginTop: s('space3'),
        }}
      >
        {vm.photo ? <Thumb photo={vm.photo} size={40} /> : null}
        <Text variant="footnote" color="inkSecondary" style={{ flex: 1 }}>
          {vm.photo
            ? 'この写真を、選んだ品の写真に加えます。'
            : 'この品を、選んだ品に加えます。'}
        </Text>
      </View>
      {vm.meals.map((m, mi) => (
        <FadeIn key={m.id} index={mi}>
          <GroupLabel title={m.label} />
          {m.items.map((i) => (
            <View key={i.key}>
              <Rule />
              <ItemRow item={i} onPress={() => onChoose?.(i.key)} />
            </View>
          ))}
          <Rule />
        </FadeIn>
      ))}
    </ScrollView>
  )
}
