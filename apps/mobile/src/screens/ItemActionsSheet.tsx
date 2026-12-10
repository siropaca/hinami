import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ButtonStack, DestructiveButton, ListRow } from '../components/Controls'
import { BottomBar, HeadingGroup, Rule } from '../components/Screen'
import { Text } from '../components/Text'
import { useSpace } from '../theme/theme'

/** Props of ItemActionsSheet. */
export interface ItemActionsSheetProps {
  /** The item's name (or its kind). */
  readonly title: string
  readonly onEdit?: () => void
  /** 前の品にまとめる: only when an earlier item in the same meal can take it. */
  readonly onMerge?: () => void
  /** 1 品にまとめる (a course kept as one item): only when the meal has two items or more. */
  readonly onMergeAll?: () => void
  readonly onExclude?: () => void
  readonly onDelete?: () => void
}

/**
 * The 「…」 of one item on 食事の詳細: tending that item (編集する, folding it into the item before or
 * the whole meal into one, keeping it out of 好み) and, last, deleting it with one calm
 * confirmation.
 */
export function ItemActionsSheet(props: ItemActionsSheetProps) {
  const s = useSpace()
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: s('space5') }}>
          <HeadingGroup>
            <Text variant="heading">この品を消しますか？</Text>
            <Text variant="body" color="inkSecondary">
              写真と付けた好みも消えます。元には戻せません。端末の写真アプリに保存した写真は、そのまま残ります。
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
        品
      </Text>
      <Text variant="heading" numberOfLines={2}>
        {props.title}
      </Text>
      <View style={{ height: s('space2') }} />
      <Rule />
      <ListRow icon="edit" label="編集する" onPress={props.onEdit} />
      {props.onMerge ? (
        <>
          <Rule />
          <ListRow
            icon="merge"
            label="前の品にまとめる"
            onPress={props.onMerge}
          />
        </>
      ) : null}
      {props.onMergeAll ? (
        <>
          <Rule />
          <ListRow
            icon="merge"
            label="1 品にまとめる"
            onPress={props.onMergeAll}
          />
        </>
      ) : null}
      <Rule />
      <ListRow
        icon="exclude"
        label="好みに入れない"
        onPress={props.onExclude}
      />
      <Rule />
      <ListRow
        icon="trash"
        label="この品を消す"
        destructive
        chevron={false}
        onPress={() => setConfirming(true)}
      />
    </ScrollView>
  )
}
