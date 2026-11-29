import { stampSize } from '@hinami/design'
import { Pressable, ScrollView, View } from 'react-native'
import {
  GlassIconButton,
  PrimaryButton,
  SecondaryButton,
} from '../components/Controls'
import { Icon } from '../components/Icon'
import { ItemThumb } from '../components/ItemThumb'
import { PressableScale } from '../components/Motion'
import { Rule } from '../components/Screen'
import { AchievementStamp } from '../components/Stamp'
import { Text } from '../components/Text'
import { useSpace, useTheme } from '../theme/theme'
import type { MealSheetVM } from './types'

/** Props of MealSheet. */
export interface MealSheetProps {
  readonly vm: MealSheetVM
  readonly onEdit?: () => void
  readonly onAddItem?: () => void
  readonly onPrevious?: (itemId: string) => void
  readonly onOpenMeal?: (mealId: string) => void
  readonly onUndo?: () => void
  /** 直す one item (each print, newest first). */
  readonly onEditItem?: (itemId: string) => void
  readonly onClose?: () => void
}

/**
 * いまの食事のシート: what was just kept, fixes (直す), 前にも, the achievements of this meal,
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
  onClose,
}: MealSheetProps) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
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
            {`${vm.label} · ${vm.count} 品`}
          </Text>
          <Text variant="title" numberOfLines={2}>
            {vm.title}
          </Text>
        </Pressable>
        {onClose ? (
          <GlassIconButton
            icon="close"
            label="閉じる"
            onPress={onClose}
            size={38}
          />
        ) : null}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {vm.thumbs.map((t) => (
          <PressableScale
            key={t.itemId}
            onPress={() => onEditItem?.(t.itemId)}
            accessibilityRole="button"
            accessibilityLabel={`${t.name ?? ''}を直す`}
            style={{ gap: 4, alignItems: 'center' }}
          >
            <ItemThumb t={t} size={96} />
            <Text variant="caption" color="gold" style={{ fontWeight: '500' }}>
              直す
            </Text>
          </PressableScale>
        ))}
      </ScrollView>
      <View>
        {vm.kindLine ? (
          <>
            <Rule />
            <Pressable
              onPress={onEdit}
              accessibilityRole="button"
              style={{
                paddingVertical: s('space3'),
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="name">{vm.kindLine.title}</Text>
                <Text variant="caption" color="inkSecondary">
                  {vm.kindLine.note}
                </Text>
              </View>
              <Icon name="forward" size={14} color="inkSecondary" />
            </Pressable>
          </>
        ) : null}
        {vm.previous ? (
          <>
            <Rule />
            <Pressable
              onPress={() => vm.previous && onPrevious?.(vm.previous.itemId)}
              accessibilityRole="button"
              style={{
                paddingVertical: s('space3'),
                flexDirection: 'row',
                alignItems: 'center',
                gap: s('space3'),
              }}
            >
              <Icon name="previous" size={20} color="inkSecondary" />
              <View style={{ flex: 1 }}>
                <Text variant="name">{vm.previous.title}</Text>
                <Text variant="caption" color="inkSecondary">
                  {vm.previous.note}
                </Text>
              </View>
              <Icon name="forward" size={14} color="inkSecondary" />
            </Pressable>
          </>
        ) : null}
        {vm.achievements.map((a) => (
          <View key={a.stamp.id}>
            <Rule />
            <View
              style={{
                paddingVertical: s('space3'),
                flexDirection: 'row',
                alignItems: 'center',
                gap: s('space3'),
              }}
            >
              <AchievementStamp
                shape={a.stamp.shape}
                size={stampSize.stampStrip + 6}
                top={a.stamp.top}
                date={a.stamp.date}
                bottom={a.stamp.bottom}
                tilt={a.stamp.tilt}
              />
              <View style={{ flex: 1 }}>
                <Text variant="name">{a.title}</Text>
                <Text variant="caption" color="inkSecondary">
                  {a.condition}
                </Text>
              </View>
            </View>
          </View>
        ))}
        <Rule />
      </View>
      <View style={{ flexDirection: 'row', gap: s('space3') }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="直す" onPress={onEdit} />
        </View>
        <View style={{ flex: 1 }}>
          <SecondaryButton label="品を足す" onPress={onAddItem} />
        </View>
      </View>
      {vm.canUndo ? (
        <Pressable
          onPress={onUndo}
          accessibilityRole="button"
          style={{ alignItems: 'center', paddingVertical: s('space2') }}
        >
          <Text variant="footnote" color="inkSecondary">
            この記録を取り消す
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  )
}
