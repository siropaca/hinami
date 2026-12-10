import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ButtonStack, DestructiveButton, ListRow } from '../components/Controls'
import { BottomBar, HeadingGroup, Rule } from '../components/Screen'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'

/** Props of MealActionsSheet. */
export interface MealActionsSheetProps {
  readonly title: string
  readonly onEdit?: () => void
  readonly onShare?: () => void
  readonly onAddItem?: () => void
  readonly onSplit?: () => void
  readonly onDelete?: () => void
}

/**
 * The 「…」 of a meal: tending a record after the fact (編集する, who sees it, adding an item,
 * splitting the meal) and, last, deleting it with one calm confirmation.
 */
export function MealActionsSheet(props: MealActionsSheetProps) {
  const s = useSpace()
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: s('space5') }}>
          <HeadingGroup>
            <Text variant="heading">この食事を消しますか？</Text>
            <Text variant="body" color="inkSecondary">
              写真と品の記録、付けた好みも消えます。元には戻せません。端末の写真アプリに保存した写真は、そのまま残ります。
            </Text>
          </HeadingGroup>
        </ScrollView>
        {/* Fixed to the sheet's bottom edge, whatever the text size. */}
        <BottomBar inset={s('space5')}>
          <ButtonStack
            secondary="やめる"
            onSecondary={() => setConfirming(false)}
          >
            <DestructiveButton label="消す" onPress={props.onDelete} />
          </ButtonStack>
        </BottomBar>
      </View>
    )
  }
  return (
    <ScrollView
      contentContainerStyle={{ padding: s('space5'), gap: s('space2') }}
    >
      <Text variant="caption" color="inkSecondary">
        食事
      </Text>
      <Text variant="heading" numberOfLines={2}>
        {props.title}
      </Text>
      <View style={{ height: s('space2') }} />
      <Rule />
      <ListRow icon="edit" label="編集する" onPress={props.onEdit} />
      <Rule />
      <ListRow icon="friends" label="見せる人" onPress={props.onShare} />
      <Rule />
      <ListRow icon="plus" label="品を足す" onPress={props.onAddItem} />
      <Rule />
      <ListRow icon="split" label="食事を分ける" onPress={props.onSplit} />
      <Rule />
      <ListRow
        icon="trash"
        label="この食事を消す"
        destructive
        chevron={false}
        onPress={() => setConfirming(true)}
      />
    </ScrollView>
  )
}
