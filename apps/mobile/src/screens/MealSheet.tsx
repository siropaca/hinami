import { printGap } from '@hinami/design'
import { Pressable, ScrollView, View } from 'react-native'
import { PrimaryButton, SecondaryButton } from '../components/Controls'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { PressableScale } from '../components/Motion'
import { BottomBar, Rule } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
import type { MealSheetVM } from './types'

/** Width of the column on the left of the sheet's rows: a stamp fills it, a mark sits in its middle. */
const leadWidth = 44
/** Size of a mark in that column (前にも, 編集する). */
const leadIcon = 26

/**
 * A row of the sheet between hairlines: a lead in the left column (a mark or a stamp, centered in
 * one width so every row's words start on one line), the title and a note, and an arrow when it
 * opens something.
 */
function SheetRow({
  lead,
  title,
  note,
  onPress,
}: {
  readonly lead: React.ReactNode
  readonly title: string
  readonly note: string
  readonly onPress?: () => void
}) {
  const s = useSpace()
  return (
    <View>
      <Rule />
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        style={{
          paddingVertical: s('space3'),
          flexDirection: 'row',
          alignItems: 'center',
          gap: s('space3'),
        }}
      >
        <View style={{ width: leadWidth, alignItems: 'center' }}>{lead}</View>
        <View style={{ flex: 1 }}>
          <Text variant="name">{title}</Text>
          <Text variant="caption" color="inkSecondary">
            {note}
          </Text>
        </View>
        {onPress ? (
          <Icon name="forward" size={14} color="inkSecondary" />
        ) : null}
      </Pressable>
    </View>
  )
}

/** Props of MealSheet. */
export interface MealSheetProps {
  readonly vm: MealSheetVM
  readonly onEdit?: () => void
  readonly onAddItem?: () => void
  readonly onPrevious?: (itemId: string) => void
  readonly onOpenMeal?: (mealId: string) => void
  readonly onUndo?: () => void
  /** 編集する one item (each print, newest first). */
  readonly onEditItem?: (itemId: string) => void
}

/**
 * いまの食事のシート: what was just kept, edits (編集する), 前にも, the achievements of this meal,
 * adding an item, and 取り消す, which lives only here.
 */
export function MealSheet({
  vm,
  onEdit,
  onAddItem,
  onPrevious,
  onOpenMeal,
  onUndo,
  onEditItem,
}: MealSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const stacked = useTextScale() >= 1.3
  const add = {
    key: 'add',
    node: <PrimaryButton label="品を足す" icon="camera" onPress={onAddItem} />,
  }
  const edit = {
    key: 'edit',
    node: <SecondaryButton label="編集する" icon="edit" onPress={onEdit} />,
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: s('space5'),
          paddingTop: s('space6'),
          gap: s('space4'),
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: s('space3'),
          }}
        >
          <Pressable
            onPress={() => onOpenMeal?.(vm.mealId)}
            accessibilityRole="button"
            accessibilityHint="食事の詳細を開きます"
            style={{ flex: 1 }}
          >
            <Text variant="caption" color="inkSecondary">
              {`${vm.label} · ${vm.count}品`}
            </Text>
            <Text variant="title" numberOfLines={2}>
              {vm.title}
            </Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: s(printGap) }}
        >
          {vm.thumbs.map((t) => (
            <PressableScale
              key={t.itemId}
              onPress={() => onEditItem?.(t.itemId)}
              accessibilityRole="button"
              accessibilityLabel={`${t.name ?? ''}を編集する`}
            >
              <ItemThumb t={t} size={96} />
            </PressableScale>
          ))}
        </ScrollView>
        {vm.canUndo ? (
          // Deletes the record, so it is destructive: shu words, on the right like every text action.
          <Pressable
            onPress={onUndo}
            accessibilityRole="button"
            style={{ alignSelf: 'flex-end', paddingVertical: s('space2') }}
          >
            <Text variant="footnote" color="shu">
              この記録を取り消す
            </Text>
          </Pressable>
        ) : null}
        <View>
          {vm.kindLine ? (
            <SheetRow
              lead={<Icon name="edit" size={leadIcon} color="inkSecondary" />}
              title={vm.kindLine.title}
              note={vm.kindLine.note}
              onPress={onEdit}
            />
          ) : null}
          {vm.previous ? (
            <SheetRow
              lead={
                <Icon name="previous" size={leadIcon} color="inkSecondary" />
              }
              title={vm.previous.title}
              note={vm.previous.note}
              onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
            />
          ) : null}
          {vm.achievements.map((a) => (
            <SheetRow
              key={a.stamp.id}
              lead={
                <AchievementStamp
                  shape={a.stamp.shape}
                  size={leadWidth}
                  subject={a.stamp.subject}
                  date={a.stamp.date}
                  bottom={a.stamp.bottom}
                  tilt={a.stamp.tilt}
                />
              }
              title={a.title}
              note={a.condition}
            />
          ))}
          <Rule />
        </View>
      </ScrollView>
      {/* Fixed to the sheet's bottom edge: the rows scroll instead of pushing them out. Side by
          side while the words fit on one line, the main button at the right; above each other at
          large text, the main button on top (direction.md, ボタンを並べるとき). */}
      <BottomBar inset={s('space5')}>
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            gap: s('space3'),
          }}
        >
          {(stacked ? [add, edit] : [edit, add]).map((button) => (
            <View key={button.key} style={{ flex: stacked ? undefined : 1 }}>
              {button.node}
            </View>
          ))}
        </View>
      </BottomBar>
    </View>
  )
}
